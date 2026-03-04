import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { createServer } from 'node:http';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import env from './src/config/env.js';
import { connectDb } from './src/config/db.js';
import { corsConfig } from './src/config/cors.js';
import { authRateLimit } from './src/middlewares/rateLimit.js';
import { logger } from './src/utils/logger.js';
import authRoutes from './src/routes/auth.js';
import userRoutes from './src/routes/users.js';
import chatRoutes from './src/routes/chats.js';
import messageRoutes from './src/routes/messages.js';
import uploadRoutes from './src/routes/uploads.js';
import adminRoutes from './src/routes/admin.js';
import callRoutes from './src/routes/calls.js';
import notificationRoutes from './src/routes/notifications.js';
import aiRoutes from './src/routes/ai.js';
import storyRoutes from './src/routes/stories.js';
import { initSocket } from './src/sockets/index.js';
import { initJobQueue, isBackgroundQueueEnabled } from './src/services/jobQueueService.js';

const app = express();
const server = createServer(app);
const serverRoot = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(serverRoot, 'uploads');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);
app.use(corsConfig);
app.use(cookieParser());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(authRateLimit);
app.use('/uploads', express.static(uploadsDir));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: 'quorvexa-server' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/stories', storyRoutes);

app.use((err, _req, res, _next) => {
  logger.error(err.message);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

async function bootstrap() {
  await mkdir(uploadsDir, { recursive: true });
  await connectDb();
  await initJobQueue();
  initSocket(server);
  server.listen(env.port, () => {
    logger.info(`Server listening on http://localhost:${env.port}`);
    logger.info(`Background queue: ${isBackgroundQueueEnabled() ? 'enabled' : 'disabled'}`);
  });
}

bootstrap();
