import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler.js';
import { validate } from '../middleware/validate.js';
import { idSchema } from '../schemas/common.js';
import { flashcardReviewSchema, flashcardSchema, quizSubmitSchema } from '../schemas/study.js';
import * as controller from '../controllers/quiz.controller.js';

export const quizRouter = Router();

quizRouter.get('/attempts', asyncHandler(controller.attempts));
quizRouter.get('/:id', validate(z.object({ id: idSchema }), 'params'), asyncHandler(controller.get));
quizRouter.post(
  '/:id/submit',
  validate(z.object({ id: idSchema }), 'params'),
  validate(quizSubmitSchema),
  asyncHandler(controller.submit),
);
quizRouter.delete(
  '/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.remove),
);

export const flashcardRouter = Router();

flashcardRouter.get('/', asyncHandler(controller.listFlashcards));
flashcardRouter.get('/stats', asyncHandler(controller.flashcardStats));
flashcardRouter.post(
  '/',
  validate(z.object({ cards: z.array(flashcardSchema).min(1).max(50) })),
  asyncHandler(controller.createFlashcards),
);
flashcardRouter.post(
  '/:id/review',
  validate(z.object({ id: idSchema }), 'params'),
  validate(flashcardReviewSchema),
  asyncHandler(controller.reviewFlashcard),
);
flashcardRouter.delete(
  '/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.deleteFlashcard),
);