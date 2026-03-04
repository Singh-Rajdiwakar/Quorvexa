import * as pushService from '../services/pushService.js';

export async function getPublicKey(_req, res) {
  const data = pushService.getPushPublicKey();
  res.json(data);
}

export async function subscribe(req, res, next) {
  try {
    const saved = await pushService.upsertPushSubscription(
      req.user.userId,
      req.body.subscription,
      req.headers['user-agent'] || ''
    );
    res.status(201).json(saved);
  } catch (error) {
    next(error);
  }
}

export async function unsubscribe(req, res, next) {
  try {
    await pushService.removePushSubscription(req.user.userId, req.body.endpoint || '');
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function sendTest(req, res, next) {
  try {
    const result = await pushService.sendPushTest(req.user.userId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
