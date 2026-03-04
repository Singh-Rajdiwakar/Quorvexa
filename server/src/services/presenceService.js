import { getRedisPublisher, isRedisReady } from '../config/redis.js';

const ONLINE_USERS_KEY = 'presence:online_users';
const USER_SOCKET_KEY = (userId) => `presence:user:${userId}:sockets`;
const LAST_SEEN_KEY = (userId) => `presence:user:${userId}:last_seen_at`;
const HEARTBEAT_KEY = (userId) => `presence:user:${userId}:heartbeat`;
const localSocketsByUser = new Map();

export async function setUserOnline(userId, socketId) {
  if (!isRedisReady()) {
    const existing = localSocketsByUser.get(String(userId)) || new Set();
    existing.add(socketId);
    localSocketsByUser.set(String(userId), existing);
    return;
  }

  const redis = getRedisPublisher();
  if (!redis) return;

  await redis.sAdd(ONLINE_USERS_KEY, String(userId));
  await redis.sAdd(USER_SOCKET_KEY(userId), socketId);
  await redis.set(HEARTBEAT_KEY(userId), Date.now(), { EX: 90 });
}

export async function setUserOfflineIfNoSockets(userId, socketId) {
  if (!isRedisReady()) {
    const existing = localSocketsByUser.get(String(userId));
    if (!existing) return { becameOffline: true, lastSeenAt: new Date().toISOString() };
    existing.delete(socketId);
    if (existing.size > 0) return { becameOffline: false };

    localSocketsByUser.delete(String(userId));
    return { becameOffline: true, lastSeenAt: new Date().toISOString() };
  }

  const redis = getRedisPublisher();
  if (!redis) return { becameOffline: true, lastSeenAt: new Date().toISOString() };

  await redis.sRem(USER_SOCKET_KEY(userId), socketId);
  const activeSockets = await redis.sCard(USER_SOCKET_KEY(userId));
  if (activeSockets > 0) return { becameOffline: false };

  const lastSeenAt = new Date().toISOString();
  await redis.sRem(ONLINE_USERS_KEY, String(userId));
  await redis.set(LAST_SEEN_KEY(userId), lastSeenAt);
  await redis.del(HEARTBEAT_KEY(userId));
  return { becameOffline: true, lastSeenAt };
}

export async function refreshPresenceHeartbeat(userId) {
  if (!isRedisReady()) return;
  const redis = getRedisPublisher();
  if (!redis) return;
  await redis.set(HEARTBEAT_KEY(userId), Date.now(), { EX: 90 });
}
