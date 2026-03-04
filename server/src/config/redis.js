import { createClient } from 'redis';
import env from './env.js';
import { logger } from '../utils/logger.js';

let publisher = null;
let subscriber = null;
let redisReady = false;

function reconnectStrategy(retries) {
  if (retries > 10) return false;
  return Math.min(1000 * retries, 5000);
}

export async function connectRedisPair() {
  if (!env.redisEnabled) {
    logger.info('Redis disabled (REDIS_ENABLED=false)');
    return null;
  }

  if (publisher && subscriber) return { publisher, subscriber };

  const pub = createClient({
    url: env.redisUrl,
    socket: {
      reconnectStrategy
    }
  });
  const sub = pub.duplicate();

  pub.on('error', (error) => {
    redisReady = false;
    logger.warn('Redis publisher error', error.message);
  });
  sub.on('error', (error) => {
    redisReady = false;
    logger.warn('Redis subscriber error', error.message);
  });
  pub.on('ready', () => {
    redisReady = true;
  });
  sub.on('ready', () => {
    redisReady = true;
  });

  await pub.connect();
  await sub.connect();

  publisher = pub;
  subscriber = sub;
  redisReady = true;
  logger.info('Redis connected');

  return { publisher, subscriber };
}

export function getRedisPublisher() {
  return publisher;
}

export function isRedisReady() {
  return redisReady;
}
