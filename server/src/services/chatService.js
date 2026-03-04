import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import ReadState from '../models/ReadState.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';
import mongoose from 'mongoose';

export async function getUserChats(userId) {
  const userObjectId = new mongoose.Types.ObjectId(String(userId));
  const chats = await Chat.find({ 'members.userId': userId })
    .populate('lastMessageId')
    .populate('members.userId', 'name avatarUrl username')
    .sort({ updatedAt: -1 })
    .lean();

  const chatIds = chats.map((chat) => chat._id);
  const readStates = await ReadState.find({ userId, chatId: { $in: chatIds } }).lean();
  const readStateMap = new Map(readStates.map((state) => [String(state.chatId), state]));

  const lastSeenIds = readStates.map((state) => state.lastSeenMessageId).filter(Boolean);
  const lastSeenMessages = await Message.find({ _id: { $in: lastSeenIds } })
    .select('_id createdAt')
    .lean();
  const lastSeenAtMap = new Map(lastSeenMessages.map((msg) => [String(msg._id), msg.createdAt]));

  const unreadCounts = await Promise.all(
    chats.map(async (chat) => {
      const readState = readStateMap.get(String(chat._id));
      const lastSeenAt = readState?.lastSeenMessageId
        ? lastSeenAtMap.get(String(readState.lastSeenMessageId))
        : null;

      const query = {
        chatId: chat._id,
        senderId: { $ne: userObjectId }
      };
      if (lastSeenAt) {
        query.createdAt = { $gt: lastSeenAt };
      }

      const count = await Message.countDocuments(query);
      return [String(chat._id), count];
    })
  );

  const unreadMap = new Map(unreadCounts);
  return chats.map((chat) => ({ ...chat, unreadCount: unreadMap.get(String(chat._id)) || 0 }));
}

export async function createDirectChat(userId, peerId) {
  const existing = await Chat.findOne({
    type: 'dm',
    members: { $all: [{ $elemMatch: { userId } }, { $elemMatch: { userId: peerId } }] }
  });
  if (existing) return existing;

  return Chat.create({
    type: 'dm',
    createdBy: userId,
    members: [
      { userId, role: 'owner' },
      { userId: peerId, role: 'member' }
    ]
  });
}

export async function createGroupChat(userId, payload) {
  const members = [{ userId, role: 'owner' }, ...payload.memberIds.map((id) => ({ userId: id, role: 'member' }))];
  return Chat.create({
    type: 'group',
    groupName: payload.groupName,
    groupAvatar: payload.groupAvatar || '',
    createdBy: userId,
    members
  });
}

export async function archiveChat(chatId, userId, archived) {
  return Chat.updateOne(
    { _id: chatId, 'members.userId': userId },
    { $set: { 'members.$.archived': archived } }
  );
}

export async function getChatMedia(chatId) {
  return Message.find({ chatId, mediaUrl: { $ne: '' } }).sort({ createdAt: -1 }).limit(100).lean();
}

function getMember(chat, userId) {
  return chat.members.find((member) => String(member.userId) === String(userId));
}

function assertCanManageMembers(chat, actorId) {
  const actor = getMember(chat, actorId);
  if (!actor) throw forbidden('Not a chat member');
  if (!['owner', 'admin'].includes(actor.role)) {
    throw forbidden('Insufficient role to manage members');
  }
  return actor;
}

export async function addMember(chatId, actorId, memberId) {
  const chat = await Chat.findById(chatId);
  if (!chat) throw notFound('Chat');
  if (chat.type !== 'group') throw badRequest('Only groups can add members');

  assertCanManageMembers(chat, actorId);
  const exists = getMember(chat, memberId);
  if (exists) throw badRequest('User already in group');

  chat.members.push({ userId: memberId, role: 'member' });
  await chat.save();
  return chat;
}

export async function removeMember(chatId, actorId, memberId) {
  const chat = await Chat.findById(chatId);
  if (!chat) throw notFound('Chat');
  if (chat.type !== 'group') throw badRequest('Only groups can remove members');

  const actor = assertCanManageMembers(chat, actorId);
  const target = getMember(chat, memberId);
  if (!target) throw notFound('Member');
  if (target.role === 'owner') throw badRequest('Owner cannot be removed');
  if (actor.role === 'admin' && target.role === 'admin') {
    throw forbidden('Admins cannot remove other admins');
  }

  chat.members = chat.members.filter((member) => String(member.userId) !== String(memberId));
  await chat.save();
  return chat;
}

export async function updateMemberRole(chatId, actorId, memberId, role) {
  const chat = await Chat.findById(chatId);
  if (!chat) throw notFound('Chat');
  if (chat.type !== 'group') throw badRequest('Only groups support roles');

  const actor = assertCanManageMembers(chat, actorId);
  if (role === 'owner') throw badRequest('Owner transfer is not supported');

  const target = getMember(chat, memberId);
  if (!target) throw notFound('Member');
  if (target.role === 'owner') throw badRequest('Owner role cannot be edited');
  if (actor.role === 'admin' && target.role === 'admin') {
    throw forbidden('Admins cannot edit other admins');
  }

  target.role = role;
  await chat.save();
  return chat;
}
