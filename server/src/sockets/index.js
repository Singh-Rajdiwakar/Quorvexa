import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import env from '../config/env.js';
import { registerSocketHandlers } from './handlers.js';
import { connectRedisPair } from '../config/redis.js';
import { logger } from '../utils/logger.js';

let ioInstance = null;

export function initSocket(server) {
  ioInstance = new Server(server, {
    pingInterval: env.socketPingIntervalMs,
    pingTimeout: env.socketPingTimeoutMs,
    cors: {
      origin: env.clientOrigins,
      credentials: true
    }
  });

  connectRedisPair()
    .then((clients) => {
      if (!clients) return;
      const { publisher, subscriber } = clients;
      ioInstance.adapter(createAdapter(publisher, subscriber));
      logger.info('Socket.IO Redis adapter enabled');
    })
    .catch((error) => {
      logger.warn('Socket.IO running without Redis adapter', error.message);
    });

  ioInstance.on('connection', (socket) => {
    registerSocketHandlers(ioInstance, socket);
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}
