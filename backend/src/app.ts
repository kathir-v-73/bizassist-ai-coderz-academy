import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { checkDatabaseHealth } from './db/client.js';
import { errorHandler } from './middleware/errorHandler.js';
import { aiRouter } from './modules/ai/ai.routes.js';
import { analyticsRouter } from './modules/analytics/analytics.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { businessRouter } from './modules/business/business.routes.js';
import { devRouter } from './modules/dev/dev.routes.js';
import { enquiriesRouter } from './modules/enquiries/enquiries.routes.js';
import { evaluationRouter } from './modules/evaluation/evaluation.routes.js';
import { feedbackRouter } from './modules/feedback/feedback.routes.js';
import { knowledgeRouter } from './modules/knowledge/knowledge.routes.js';
import { productsRouter } from './modules/products/products.routes.js';
import { promotionsRouter } from './modules/promotions/promotions.routes.js';
import { publicRouter } from './modules/public/public.routes.js';
import { repliesRouter } from './modules/replies/replies.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(): express.Express {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      limit: env.NODE_ENV === 'test' ? 1000 : 200,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please slow down and try again shortly.',
        },
      },
    }),
  );

  app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

  app.get('/api/health', async (_req, res) => {
    const dbOk = await checkDatabaseHealth();
    res.status(dbOk ? 200 : 503).json({
      status: dbOk ? 'ok' : 'degraded',
      database: dbOk ? 'connected' : 'disconnected',
      aiConfigured: Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0),
      model: env.GEMINI_MODEL,
      embeddingModel: env.GEMINI_EMBEDDING_MODEL,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/business', businessRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/enquiries', enquiriesRouter);
  app.use('/api/replies', repliesRouter);
  app.use('/api/knowledge', knowledgeRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/feedback', feedbackRouter);
  app.use('/api/promotions', promotionsRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/evaluation', evaluationRouter);
  app.use('/api/dev', devRouter);

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  app.use(errorHandler);
  return app;
}
