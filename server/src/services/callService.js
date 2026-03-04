import mongoose from 'mongoose';
import Chat from '../models/Chat.js';
import CallSession from '../models/CallSession.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';

function asObjectId(value) {
  return new mongoose.Types.ObjectId(String(value));
}

function normalizeParticipants(chat, actorId) {
  return (chat.members || []).map((member) => ({
    userId: asObjectId(member.userId),
    status: String(member.userId) === String(actorId) ? 'accepted' : 'ringing',
    joinedAt: String(member.userId) === String(actorId) ? new Date() : null
  }));
}

export async function startCall(chatId, initiatedBy, type = 'voice') {
  const chat = await Chat.findById(chatId).lean();
  if (!chat) throw notFound('Chat');
  const isMember = (chat.members || []).some((member) => String(member.userId) === String(initiatedBy));
  if (!isMember) throw forbidden('Not a member of this chat');
  if (!['voice', 'video'].includes(type)) throw badRequest('Invalid call type');

  const activeCall = await CallSession.findOne({
    chatId,
    status: { $in: ['ringing', 'ongoing'] }
  }).lean();
  if (activeCall) {
    return activeCall;
  }

  const session = await CallSession.create({
    chatId,
    initiatedBy,
    type,
    status: 'ringing',
    participants: normalizeParticipants(chat, initiatedBy),
    startedAt: new Date()
  });

  return session.toObject();
}

export async function acceptCall(callId, userId) {
  const call = await CallSession.findById(callId);
  if (!call) throw notFound('Call');
  const participant = call.participants.find((entry) => String(entry.userId) === String(userId));
  if (!participant) throw forbidden('Not part of this call');

  participant.status = 'accepted';
  if (!participant.joinedAt) participant.joinedAt = new Date();

  if (call.status === 'ringing') {
    call.status = 'ongoing';
  }

  await call.save();
  return call.toObject();
}

export async function declineCall(callId, userId) {
  const call = await CallSession.findById(callId);
  if (!call) throw notFound('Call');
  const participant = call.participants.find((entry) => String(entry.userId) === String(userId));
  if (!participant) throw forbidden('Not part of this call');

  participant.status = 'declined';
  participant.leftAt = new Date();

  const acceptedCount = call.participants.filter((entry) => entry.status === 'accepted').length;
  const pendingCount = call.participants.filter((entry) => entry.status === 'ringing').length;

  if (acceptedCount === 0 && pendingCount === 0) {
    call.status = 'missed';
    call.endedAt = new Date();
  }

  await call.save();
  return call.toObject();
}

export async function endCall(callId, userId, status = 'ended') {
  const call = await CallSession.findById(callId);
  if (!call) throw notFound('Call');
  const participant = call.participants.find((entry) => String(entry.userId) === String(userId));
  if (!participant) throw forbidden('Not part of this call');

  participant.status = 'left';
  participant.leftAt = new Date();
  call.status = ['ended', 'cancelled', 'missed'].includes(status) ? status : 'ended';
  call.endedAt = new Date();

  if (call.startedAt && call.endedAt) {
    call.durationSec = Math.max(0, Math.round((call.endedAt.getTime() - call.startedAt.getTime()) / 1000));
  }

  await call.save();
  return call.toObject();
}

export async function expireRingingCall(callId) {
  const call = await CallSession.findById(callId);
  if (!call || call.status !== 'ringing') return null;

  call.status = 'missed';
  call.endedAt = new Date();
  call.participants = call.participants.map((participant) => ({
    ...participant.toObject(),
    status: participant.status === 'ringing' ? 'missed' : participant.status,
    leftAt: participant.leftAt || new Date()
  }));
  await call.save();
  return call.toObject();
}

export async function getCallHistory(userId, page = 1, limit = 30) {
  const skip = (Math.max(page, 1) - 1) * Math.max(limit, 1);
  return CallSession.find({ 'participants.userId': userId })
    .populate('chatId', 'type groupName groupAvatar members')
    .populate('initiatedBy', 'name username avatarUrl')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Math.min(limit, 100))
    .lean();
}
