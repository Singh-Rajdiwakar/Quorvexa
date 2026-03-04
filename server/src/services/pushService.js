import webpush from 'web-push';
import env from '../config/env.js';
import PushSubscription from '../models/PushSubscription.js';
import Chat from '../models/Chat.js';
import User from '../models/User.js';
import { badRequest } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

let vapidConfigured = false;

function isPushConfigured() {
  return Boolean(env.vapidPublicKey && env.vapidPrivateKey && env.vapidSubject);
}

function configureVapidIfNeeded() {
  if (vapidConfigured || !isPushConfigured()) return;
  webpush.setVapidDetails(env.vapidSubject, env.vapidPublicKey, env.vapidPrivateKey);
  vapidConfigured = true;
}

function assertValidSubscription(subscription) {
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    throw badRequest('Invalid push subscription payload');
  }
}

export function getPushPublicKey() {
  return {
    enabled: isPushConfigured(),
    publicKey: env.vapidPublicKey || ''
  };
}

export async function upsertPushSubscription(userId, subscription, userAgent = '') {
  if (!isPushConfigured()) {
    throw badRequest('Push notifications are not configured on server');
  }

  assertValidSubscription(subscription);
  const payload = {
    userId,
    endpoint: subscription.endpoint,
    keys: {
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth
    },
    userAgent,
    isActive: true,
    failureReason: ''
  };

  const saved = await PushSubscription.findOneAndUpdate(
    { endpoint: subscription.endpoint },
    { $set: payload, $setOnInsert: { createdAt: new Date() } },
    { upsert: true, new: true }
  ).lean();

  return saved;
}

export async function removePushSubscription(userId, endpoint) {
  if (!endpoint) throw badRequest('endpoint is required');
  await PushSubscription.deleteOne({ userId, endpoint });
}

export async function removeAllPushSubscriptionsForUser(userId) {
  await PushSubscription.deleteMany({ userId });
}

async function markSubscriptionFailure(subscriptionId, reason = '') {
  await PushSubscription.updateOne(
    { _id: subscriptionId },
    { $set: { lastFailureAt: new Date(), failureReason: reason } }
  );
}

async function markSubscriptionSuccess(subscriptionId) {
  await PushSubscription.updateOne(
    { _id: subscriptionId },
    { $set: { lastSuccessAt: new Date(), isActive: true, failureReason: '' } }
  );
}

async function disableSubscription(subscriptionId, reason = '') {
  await PushSubscription.updateOne(
    { _id: subscriptionId },
    { $set: { isActive: false, lastFailureAt: new Date(), failureReason: reason } }
  );
}

export async function sendPushToUsers(userIds, payload) {
  if (!isPushConfigured()) return { sent: 0, failed: 0, skipped: userIds.length };
  configureVapidIfNeeded();

  const subscriptions = await PushSubscription.find({
    userId: { $in: userIds },
    isActive: true
  }).lean();

  if (!subscriptions.length) return { sent: 0, failed: 0, skipped: userIds.length };

  let sent = 0;
  let failed = 0;

  const body = JSON.stringify(payload);
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.keys.p256dh,
              auth: subscription.keys.auth
            }
          },
          body
        );
        sent += 1;
        await markSubscriptionSuccess(subscription._id);
      } catch (error) {
        failed += 1;
        const code = Number(error?.statusCode || 0);
        if (code === 404 || code === 410) {
          await disableSubscription(subscription._id, `endpoint-gone:${code}`);
          return;
        }
        await markSubscriptionFailure(subscription._id, error?.message || 'send-failed');
      }
    })
  );

  return { sent, failed, skipped: Math.max(0, userIds.length - subscriptions.length) };
}

export async function dispatchChatMessagePush({ chatId, senderId, messageId, text = '', type = 'text' }) {
  const chat = await Chat.findById(chatId).lean();
  if (!chat) return { sent: 0, failed: 0, skipped: 0 };

  const recipientIds = (chat.members || [])
    .map((member) => String(member.userId))
    .filter((id) => id !== String(senderId));

  if (!recipientIds.length) return { sent: 0, failed: 0, skipped: 0 };

  const users = await User.find({ _id: { $in: recipientIds } })
    .select('notificationPrefs name')
    .lean();

  const pushEnabledUserIds = users
    .filter((user) => user.notificationPrefs?.inApp !== false)
    .map((user) => String(user._id));

  if (!pushEnabledUserIds.length) return { sent: 0, failed: 0, skipped: recipientIds.length };

  const sender = await User.findById(senderId).select('name username').lean();
  const senderName = sender?.name || sender?.username || 'New message';
  const safeText = String(text || '').trim();
  const contentText = safeText || (type === 'image' ? 'Sent an image' : 'Sent an attachment');

  return sendPushToUsers(pushEnabledUserIds, {
    title: senderName,
    body: contentText.slice(0, 120),
    tag: `chat:${chatId}`,
    data: {
      type: 'chat:new_message',
      chatId: String(chatId),
      messageId: String(messageId)
    }
  });
}

export async function sendPushTest(userId) {
  return sendPushToUsers([String(userId)], {
    title: 'Quorvexa Push Test',
    body: 'Push notifications are working.',
    tag: `user:${userId}:test`,
    data: {
      type: 'system:test',
      at: new Date().toISOString()
    }
  });
}

export async function cleanupStaleSubscriptions() {
  const threshold = new Date(Date.now() - 1000 * 60 * 60 * 24 * 30);
  const result = await PushSubscription.deleteMany({
    isActive: false,
    updatedAt: { $lt: threshold }
  });
  logger.info(`Push subscription cleanup removed ${result.deletedCount} entries`);
  return result.deletedCount;
}
