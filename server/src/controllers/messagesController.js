import * as messageService from '../services/messageService.js';
import { getIO } from '../sockets/index.js';

export async function getMessages(req, res, next) {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 30);
    const data = await messageService.getMessages(req.params.chatId, page, limit);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const msg = await messageService.sendMessage(req.user.userId, { ...req.body, chatId: req.params.chatId });

    const io = getIO();
    if (io) {
      io.to(`chat:${req.params.chatId}`).emit('msg:new', msg);
      io.to(`chat:${req.params.chatId}`).emit('chat:update', {
        chatId: req.params.chatId,
        lastMessageId: msg._id
      });
    }

    res.status(201).json(msg);
  } catch (error) {
    next(error);
  }
}

export async function seen(req, res, next) {
  try {
    const updated = await messageService.markSeen(req.params.chatId, req.user.userId, req.body.messageId);
    const io = getIO();
    if (io) {
      io.to(`chat:${req.params.chatId}`).emit('msg:status', {
        messageId: req.body.messageId,
        userId: req.user.userId,
        status: 'seen',
        seenBy: updated?.seenBy || [],
        deliveredTo: updated?.deliveredTo || []
      });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function delivered(req, res, next) {
  try {
    const updated = await messageService.markDelivered(req.params.chatId, req.user.userId, req.body.messageId);
    const io = getIO();
    if (io) {
      io.to(`chat:${req.params.chatId}`).emit('msg:status', {
        messageId: req.body.messageId,
        userId: req.user.userId,
        status: 'delivered',
        seenBy: updated?.seenBy || [],
        deliveredTo: updated?.deliveredTo || []
      });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function search(req, res, next) {
  try {
    const query = String(req.query.q || '').trim();
    if (!query) return res.json([]);

    const data = await messageService.searchMessages(req.params.chatId, query, Number(req.query.limit || 30));
    res.json(data);
  } catch (error) {
    next(error);
  }
}
