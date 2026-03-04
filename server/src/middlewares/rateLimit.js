import rateLimit from 'express-rate-limit';
import env from '../config/env.js';

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 300 : 50000,
  skip: (req) => req.path === '/health',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({ message: 'Too many requests, please wait a bit and retry.' });
  }
});
