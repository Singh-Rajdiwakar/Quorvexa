import * as callService from '../services/callService.js';

export async function getHistory(req, res, next) {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 30);
    const history = await callService.getCallHistory(req.user.userId, page, limit);
    res.json(history);
  } catch (error) {
    next(error);
  }
}

export async function start(req, res, next) {
  try {
    const session = await callService.startCall(req.body.chatId, req.user.userId, req.body.type || 'voice');
    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
}

export async function accept(req, res, next) {
  try {
    const session = await callService.acceptCall(req.params.callId, req.user.userId);
    res.json(session);
  } catch (error) {
    next(error);
  }
}

export async function decline(req, res, next) {
  try {
    const session = await callService.declineCall(req.params.callId, req.user.userId);
    res.json(session);
  } catch (error) {
    next(error);
  }
}

export async function end(req, res, next) {
  try {
    const session = await callService.endCall(req.params.callId, req.user.userId, req.body.status || 'ended');
    res.json(session);
  } catch (error) {
    next(error);
  }
}
