import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { unauthorized } from '../utils/errors.js';
import User from '../models/User.js';

export async function authMiddleware(req, _res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) return next(unauthorized('Missing access token'));

  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret);
    const user = await User.findById(decoded.userId).select('_id username isBanned').lean();
    if (!user) return next(unauthorized('User not found'));
    if (user.isBanned) return next(unauthorized('Account is banned'));
    req.user = decoded;
    return next();
  } catch {
    return next(unauthorized('Invalid access token'));
  }
}
