import Message from '../models/Message.js';
import Chat from '../models/Chat.js';
import ReadState from '../models/ReadState.js';
import { enqueueChatPushNotification } from './jobQueueService.js';

export async function sendMessage(userId, payload) {
  const message = await Message.create({
    chatId: payload.chatId,
    senderId: userId,
    type: payload.type || 'text',
    text: payload.text || '',
    mediaUrl: payload.mediaUrl || '',
    fileMeta: payload.fileMeta,
    replyToMessageId: payload.replyToMessageId || null,
    clientTempId: payload.tempId || '',
    deliveredTo: [userId],
    seenBy: [userId]
  });

  await Chat.findByIdAndUpdate(payload.chatId, { lastMessageId: message._id });

  await enqueueChatPushNotification({
    chatId: String(payload.chatId),
    senderId: String(userId),
    messageId: String(message._id),
    text: message.text,
    type: message.type
  }).catch(() => {});

  return message;
}

export async function getMessages(chatId, page = 1, limit = 30) {
  const skip = (page - 1) * limit;
  return Message.find({ chatId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
}

export async function markSeen(chatId, userId, messageId) {
  await ReadState.findOneAndUpdate(
    { chatId, userId },
    { $set: { lastSeenMessageId: messageId } },
    { upsert: true, new: true }
  );

  return Message.findOneAndUpdate(
    { _id: messageId, chatId },
    { $addToSet: { seenBy: userId, deliveredTo: userId } },
    { new: true }
  ).lean();
}

export async function markDelivered(chatId, userId, messageId) {
  await ReadState.findOneAndUpdate(
    { chatId, userId },
    { $set: { lastDeliveredMessageId: messageId } },
    { upsert: true, new: true }
  );

  return Message.findOneAndUpdate(
    { _id: messageId, chatId },
    { $addToSet: { deliveredTo: userId } },
    { new: true }
  ).lean();
}

export async function searchMessages(chatId, query, limit = 30) {
  return Message.find({
    chatId,
    text: { $regex: query, $options: 'i' }
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}
