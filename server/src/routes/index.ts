import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../lib/async-handler.js';
import { validate } from '../middleware/validate.js';
import { searchQuerySchema } from '../schemas/study.js';
import { dashboard, search } from '../controllers/dashboard.controller.js';
import { authRouter } from './auth.routes.js';
import { taskRouter } from './task.routes.js';
import { diaryRouter } from './diary.routes.js';
import { studyRouter } from './study.routes.js';
import { mediaRouter } from './media.routes.js';
import { flashcardRouter, quizRouter } from './quiz.routes.js';
import { aiRouter } from './ai.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

apiRouter.use('/auth', authRouter);

apiRouter.use(requireAuth);
apiRouter.get('/dashboard', asyncHandler(dashboard));
apiRouter.get('/search', validate(searchQuerySchema, 'query'), asyncHandler(search));
apiRouter.use('/tasks', taskRouter);
apiRouter.use('/diary', diaryRouter);
apiRouter.use('/study', studyRouter);
apiRouter.use('/media', mediaRouter);
apiRouter.use('/quizzes', quizRouter);
apiRouter.use('/flashcards', flashcardRouter);
apiRouter.use('/ai', aiRouter);