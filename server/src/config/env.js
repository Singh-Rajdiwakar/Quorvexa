import dotenv from 'dotenv';

dotenv.config();

function toBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).toLowerCase() === 'true';
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/quorvexa',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:2004')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTokenTtl: process.env.REFRESH_TOKEN_TTL || '7d',
  redisEnabled: toBoolean(process.env.REDIS_ENABLED, false),
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  jobQueueEnabled: toBoolean(process.env.JOB_QUEUE_ENABLED, undefined),
  socketHeartbeatTimeoutMs: Number(process.env.SOCKET_HEARTBEAT_TIMEOUT_MS || 70000),
  socketPingIntervalMs: Number(process.env.SOCKET_PING_INTERVAL_MS || 25000),
  socketPingTimeoutMs: Number(process.env.SOCKET_PING_TIMEOUT_MS || 20000),
  callInviteTimeoutSec: Number(process.env.CALL_INVITE_TIMEOUT_SEC || 45),
  vapidSubject: process.env.VAPID_SUBJECT || '',
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY || '',
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY || '',
  uploadProvider: process.env.UPLOAD_PROVIDER || 'local',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || ''
};

export default env;
