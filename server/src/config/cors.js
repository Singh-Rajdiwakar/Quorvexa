import cors from 'cors';
import env from './env.js';

export const corsConfig = cors({
  origin: env.clientOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
});
