import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { env } from './lib/env.js';
import { apiLimiter } from './middleware/rate-limit.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { apiRouter } from './routes/index.js';

/**
 * Клієнтська збірка може лежати поруч із сервером або в корені монорепо,
 * а cwd залежить від того, як саме запущено процес.
 */
function resolveClientDist(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), 'client/dist'),
    path.resolve(process.cwd(), '../client/dist'),
    path.resolve(here, '../../client/dist'),
    path.resolve(here, '../../../client/dist'),
  ];

  return candidates.find((candidate) => existsSync(path.join(candidate, 'index.html'))) ?? candidates[0];
}

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // У продакшні клієнт і API на одному origin, тому CORS потрібен лише
  // для окремих джерел (локальна розробка, кастомний домен).
  const allowedOrigins = env.CLIENT_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.use('/api', apiLimiter, apiRouter);

  // У продакшні клієнт збирається в client/dist і роздається тим самим сервером.
  if (env.NODE_ENV === 'production') {
    const clientDist = resolveClientDist();
    app.use(express.static(clientDist));
    app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}