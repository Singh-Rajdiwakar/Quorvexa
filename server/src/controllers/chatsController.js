import * as chatService from '../services/chatService.js';
import Chat from '../models/Chat.js';
import { getIO } from '../sockets/index.js';

async function emitGroupUpdate(chatId, action, payload = {}) {
  const io = getIO();
  if (!io) return;

  const chat = await Chat.findById(chatId)
    .populate('lastMessageId')
    .populate('members.userId', 'name avatarUrl username')
    .lean();
  if (!chat) return;

  io.to(`chat:${chatId}`).emit('chat:member-update', { chatId: String(chatId), action, ...payload, chat });
  io.emit('chat:update', { chatId: String(chatId), action, chat });
}

export async function getChats(req, res, next) {
  try {
    const chats = await chatService.getUserChats(req.user.userId);
    res.json(chats);
  } catch (error) {
    next(error);
  }
}

export async function createDm(req, res, next) {
  try {
    const chat = await chatService.createDirectChat(req.user.userId, req.body.peerId);
    res.status(201).json(chat);
  } catch (error) {
    next(error);
  }
}

export async function createGroup(req, res, next) {
  try {
    const chat = await chatService.createGroupChat(req.user.userId, req.body);
    res.status(201).json(chat);
  } catch (error) {
    next(error);
  }
}

export async function archive(req, res, next) {
  try {
    await chatService.archiveChat(req.params.chatId, req.user.userId, req.body.archived);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function media(req, res, next) {
  try {
    const media = await chatService.getChatMedia(req.params.chatId);
    res.json(media);
  } catch (error) {
    next(error);
  }
}

export async function addMember(req, res, next) {
  try {
    const chat = await chatService.addMember(req.params.chatId, req.user.userId, req.body.memberId);
    await emitGroupUpdate(req.params.chatId, 'member:add', { memberId: req.body.memberId });
    res.json(chat);
  } catch (error) {
    next(error);
  }
}

export async function removeMember(req, res, next) {
  try {
    const chat = await chatService.removeMember(req.params.chatId, req.user.userId, req.params.memberId);
    await emitGroupUpdate(req.params.chatId, 'member:remove', { memberId: req.params.memberId });
    res.json(chat);
  } catch (error) {
    next(error);
  }
}

export async function updateMemberRole(req, res, next) {
  try {
    const chat = await chatService.updateMemberRole(
      req.params.chatId,
      req.user.userId,
      req.params.memberId,
      req.body.role
    );
    await emitGroupUpdate(req.params.chatId, 'member:role', {
      memberId: req.params.memberId,
      role: req.body.role
    });
    res.json(chat);
  } catch (error) {
    next(error);
  }
}
