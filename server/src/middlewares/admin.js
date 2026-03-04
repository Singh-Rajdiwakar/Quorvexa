import User from '../models/User.js';
import { forbidden } from '../utils/errors.js';

export async function adminMiddleware(req, _res, next) {
  const user = await User.findById(req.user.userId).select('isAdmin isBanned').lean();
  if (!user || !user.isAdmin) return next(forbidden('Admin access required'));
  if (user.isBanned) return next(forbidden('Account banned'));
  return next();
}
