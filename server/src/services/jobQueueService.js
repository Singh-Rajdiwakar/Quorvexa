import IORedis from 'ioredis';
import { Queue, Worker } from 'bullmq';
import env from '../config/env.js';
import { logger } from '../utils/logger.js';
import { cleanupStaleSubscriptions, dispatchChatMessagePush } from './pushService.js';

const QUEUE_NAME = 'quorvexa-jobs';

let redisConnection = null;
let queue = null;
let worker = null;
let initialized = false;
let queueEnabled = false;

function isQueueEnabledByConfig() {
  if (typeof env.jobQueueEnabled === 'boolean') return env.jobQueueEnabled;
  return env.redisEnabled;
}

async function processJob(job) {
  if (job.name === 'push:chat-message') {
    await dispatchChatMessagePush(job.data);
    return;
  }
  if (job.name === 'cleanup:push-subscriptions') {
    await cleanupStaleSubscriptions();
    return;
  }
}

async function createQueueInfra() {
  redisConnection = new IORedis(env.redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true
  });
  redisConnection.on('error', (error) => {
    logger.warn('BullMQ redis connection error', error.message);
  });
  await redisConnection.ping();

  queue = new Queue(QUEUE_NAME, {
    connection: redisConnection,
    defaultJobOptions: {
      removeOnComplete: 100,
      removeOnFail: 200
    }
  });

  worker = new Worker(QUEUE_NAME, processJob, {
    connection: redisConnection.duplicate(),
    concurrency: 4
  });

  worker.on('failed', (job, error) => {
    logger.warn(`Queue job failed (${job?.name || 'unknown'})`, error.message);
  });
}

export async function initJobQueue() {
  if (initialized) return;
  initialized = true;

  if (!isQueueEnabledByConfig()) {
    logger.info('Background queue disabled by configuration');
    queueEnabled = false;
    return;
  }

  try {
    await createQueueInfra();
    await queue.add(
      'cleanup:push-subscriptions',
      {},
      {
        repeat: { every: 1000 * 60 * 60 * 6 },
        jobId: 'cleanup:push-subscriptions:6h'
      }
    );
    queueEnabled = true;
    logger.info('Background queue started');
  } catch (error) {
    queueEnabled = false;
    logger.warn('Background queue disabled (init failed)', error.message);
  }
}

export async function enqueueChatPushNotification(payload) {
  if (queueEnabled && queue) {
    await queue.add('push:chat-message', payload, {
      attempts: 4,
      backoff: { type: 'exponential', delay: 1000 }
    });
    return;
  }

  await dispatchChatMessagePush(payload);
}

export function isBackgroundQueueEnabled() {
  return queueEnabled;
}
