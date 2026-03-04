import mongoose from 'mongoose';
import env from './env.js';
import { logger } from '../utils/logger.js';

export async function connectDb() {
  try {
    await mongoose.connect(env.mongoUri, { autoIndex: true });
    logger.info('MongoDB connected');
  } catch (error) {
    logger.error('MongoDB connection failed', error.message);
    process.exit(1);
  }
}
