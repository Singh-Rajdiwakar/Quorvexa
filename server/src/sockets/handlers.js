import ReadState from '../models/ReadState.js';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { logger } from '../utils/logger.js';
import * as messageService from '../services/messageService.js';
import * as callService from '../services/callService.js';
import {
  refreshPresenceHeartbeat,
  setUserOfflineIfNoSockets,
  setUserOnline
} from '../services/presenceService.js';

const HEARTBEAT_CHECK_INTERVAL_MS = 15000;

function normalizeSinceDate(input) {
  if (!input) return new Date(0);
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) return new Date(0);
  return parsed;
}

async function buildMissedSync(userId, since) {
  const sinceDate = normalizeSinceDate(since);
  const chats = await Chat.find({ 'members.userId': userId })
    .select('_id lastMessageId updatedAt')
    .lean();

  const chatIds = chats.map((chat) => chat._id);
  const missedMessages = await Message.find({
    chatId: { $in: chatIds },
    createdAt: { $gt: sinceDate }
  })
    .sort({ createdAt: 1 })
    .limit(200)
    .lean();

  const updatedChats = chats
    .filter((chat) => chat.updatedAt && new Date(chat.updatedAt).getTime() > sinceDate.getTime())
    .map((chat) => ({
      chatId: String(chat._id),
      lastMessageId: chat.lastMessageId ? String(chat.lastMessageId) : null,
      updatedAt: chat.updatedAt
    }));

  return {
    since: sinceDate.toISOString(),
    serverTime: new Date().toISOString(),
    missedMessages,
    updatedChats
  };
}

function startHeartbeatWatcher(io, socket) {
  socket.data.lastHeartbeatAt = Date.now();

  const timer = setInterval(() => {
    const lastHeartbeatAt = socket.data.lastHeartbeatAt || 0;
    if (Date.now() - lastHeartbeatAt <= env.socketHeartbeatTimeoutMs) return;

    const userId = socket.data.userId;
    if (userId) {
      io.emit('presence:update', {
        userId,
        online: false,
        lastSeenAt: new Date().toISOString()
      });
    }
    socket.disconnect(true);
  }, HEARTBEAT_CHECK_INTERVAL_MS);

  socket.data.heartbeatTimer = timer;
}

async function emitCallState(io, call, eventName, extra = {}) {
  if (!call) return;
  const chatId = String(call.chatId);
  io.to(`chat:${chatId}`).emit(eventName, { call, ...extra });

  (call.participants || []).forEach((participant) => {
    io.to(`user:${participant.userId}`).emit(eventName, {
      call,
      ...extra
    });
  });
}

export function registerSocketHandlers(io, socket) {
  startHeartbeatWatcher(io, socket);

  socket.on('auth:join', async ({ token }) => {
    try {
      if (!token) return;
      const decoded = jwt.verify(token, env.jwtAccessSecret);
      const userId = String(decoded.userId);

      socket.data.userId = userId;
      socket.join(`user:${userId}`);
      socket.data.lastHeartbeatAt = Date.now();
      await setUserOnline(userId, socket.id);
      await refreshPresenceHeartbeat(userId);
      io.emit('presence:update', { userId, online: true, lastSeenAt: null });
    } catch (error) {
      logger.warn('Socket auth:join failed', error.message);
      socket.disconnect(true);
    }
  });

  socket.on('chat:join', ({ chatId }) => {
    socket.join(`chat:${chatId}`);
  });

  socket.on('presence:ping', (_payload, callback) => {
    socket.data.lastHeartbeatAt = Date.now();
    if (socket.data.userId) {
      refreshPresenceHeartbeat(socket.data.userId).catch(() => {});
    }
    const response = { ok: true, ts: Date.now() };
    socket.emit('presence:pong', response);
    if (typeof callback === 'function') callback(response);
  });

  socket.on('sync:missed', async ({ since } = {}, callback) => {
    if (!socket.data.userId) return;
    try {
      const payload = await buildMissedSync(socket.data.userId, since);
      socket.emit('sync:state', payload);
      if (typeof callback === 'function') callback({ ok: true, ...payload });
    } catch (error) {
      logger.warn('sync:missed failed', error.message);
      if (typeof callback === 'function') callback({ ok: false, message: 'Sync failed' });
    }
  });

  socket.on('msg:send', async (payload) => {
    if (!socket.data.userId) return;

    const message = await messageService.sendMessage(socket.data.userId, payload);
    io.to(`chat:${payload.chatId}`).emit('msg:new', message);
    io.to(`chat:${payload.chatId}`).emit('chat:update', {
      chatId: payload.chatId,
      lastMessageId: message._id
    });
  });

  socket.on('msg:typing', ({ chatId, isTyping }) => {
    socket.to(`chat:${chatId}`).emit('typing:update', {
      chatId,
      userId: socket.data.userId,
      isTyping
    });
  });

  socket.on('msg:seen', async ({ chatId, messageId }) => {
    const updated = await messageService.markSeen(chatId, socket.data.userId, messageId);
    io.to(`chat:${chatId}`).emit('msg:status', {
      messageId,
      userId: socket.data.userId,
      status: 'seen',
      seenBy: updated?.seenBy || [],
      deliveredTo: updated?.deliveredTo || []
    });
  });

  socket.on('msg:delivered', async ({ chatId, messageId }) => {
    const updated = await messageService.markDelivered(chatId, socket.data.userId, messageId);
    io.to(`chat:${chatId}`).emit('msg:status', {
      messageId,
      userId: socket.data.userId,
      status: 'delivered',
      seenBy: updated?.seenBy || [],
      deliveredTo: updated?.deliveredTo || []
    });
  });

  socket.on('call:start', async ({ chatId, type = 'voice' } = {}, callback) => {
    if (!socket.data.userId) return;
    try {
      const call = await callService.startCall(chatId, socket.data.userId, type);
      socket.join(`call:${call._id}`);
      await emitCallState(io, call, 'call:incoming', {
        fromUserId: socket.data.userId,
        chatId,
        callId: String(call._id)
      });

      setTimeout(async () => {
        const expired = await callService.expireRingingCall(call._id);
        if (!expired) return;
        await emitCallState(io, expired, 'call:ended', {
          chatId: String(expired.chatId),
          callId: String(expired._id),
          reason: 'missed-timeout'
        });
      }, env.callInviteTimeoutSec * 1000);

      if (typeof callback === 'function') callback({ ok: true, call });
    } catch (error) {
      logger.warn('call:start failed', error.message);
      if (typeof callback === 'function') callback({ ok: false, message: error.message });
    }
  });

  socket.on('call:accept', async ({ callId } = {}, callback) => {
    if (!socket.data.userId) return;
    try {
      const call = await callService.acceptCall(callId, socket.data.userId);
      socket.join(`call:${callId}`);
      await emitCallState(io, call, 'call:accepted', {
        callId: String(call._id),
        userId: socket.data.userId
      });
      if (typeof callback === 'function') callback({ ok: true, call });
    } catch (error) {
      logger.warn('call:accept failed', error.message);
      if (typeof callback === 'function') callback({ ok: false, message: error.message });
    }
  });

  socket.on('call:decline', async ({ callId } = {}, callback) => {
    if (!socket.data.userId) return;
    try {
      const call = await callService.declineCall(callId, socket.data.userId);
      await emitCallState(io, call, 'call:declined', {
        callId: String(call._id),
        userId: socket.data.userId
      });
      if (typeof callback === 'function') callback({ ok: true, call });
    } catch (error) {
      logger.warn('call:decline failed', error.message);
      if (typeof callback === 'function') callback({ ok: false, message: error.message });
    }
  });

  socket.on('call:end', async ({ callId, status = 'ended' } = {}, callback) => {
    if (!socket.data.userId) return;
    try {
      const call = await callService.endCall(callId, socket.data.userId, status);
      await emitCallState(io, call, 'call:ended', {
        callId: String(call._id),
        userId: socket.data.userId
      });
      if (typeof callback === 'function') callback({ ok: true, call });
    } catch (error) {
      logger.warn('call:end failed', error.message);
      if (typeof callback === 'function') callback({ ok: false, message: error.message });
    }
  });

  socket.on('call:offer', ({ callId, chatId, toUserId, sdp } = {}, callback) => {
    if (!socket.data.userId || !toUserId || !sdp) return;
    io.to(`user:${toUserId}`).emit('call:offer', {
      callId,
      chatId,
      fromUserId: socket.data.userId,
      sdp
    });
    if (typeof callback === 'function') callback({ ok: true });
  });

  socket.on('call:answer', ({ callId, chatId, toUserId, sdp } = {}, callback) => {
    if (!socket.data.userId || !toUserId || !sdp) return;
    io.to(`user:${toUserId}`).emit('call:answer', {
      callId,
      chatId,
      fromUserId: socket.data.userId,
      sdp
    });
    if (typeof callback === 'function') callback({ ok: true });
  });

  socket.on('call:ice', ({ callId, chatId, toUserId, candidate } = {}, callback) => {
    if (!socket.data.userId || !toUserId || !candidate) return;
    io.to(`user:${toUserId}`).emit('call:ice', {
      callId,
      chatId,
      fromUserId: socket.data.userId,
      candidate
    });
    if (typeof callback === 'function') callback({ ok: true });
  });

  socket.on('disconnect', async () => {
    if (socket.data.heartbeatTimer) {
      clearInterval(socket.data.heartbeatTimer);
      socket.data.heartbeatTimer = null;
    }

    const userId = socket.data.userId;
    if (!userId) return;

    await ReadState.updateMany({ userId }, { $set: { updatedAt: new Date() } });
    const { becameOffline, lastSeenAt } = await setUserOfflineIfNoSockets(userId, socket.id);
    if (becameOffline) {
      io.emit('presence:update', { userId, online: false, lastSeenAt: lastSeenAt || new Date().toISOString() });
    }
    logger.info(`Socket disconnected ${socket.id}`);
  });
}
