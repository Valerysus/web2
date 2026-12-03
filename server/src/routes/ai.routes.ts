import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler.js';
import { validate } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rate-limit.js';
import { daySchema, idSchema } from '../schemas/common.js';
import { quizGenerateSchema, searchQuerySchema } from '../schemas/study.js';
import { mediaRecommendSchema } from '../schemas/media.js';
import * as controller from '../controllers/ai.controller.js';

export const aiRouter = Router();

aiRouter.use(aiLimiter);

aiRouter.post(
  '/task-breakdown',
  validate(
    z.object({
      taskId: idSchema.optional(),
      title: z.string().trim().min(1).max(200).optional(),
      description: z.string().max(4000).nullable().optional(),
    }),
  ),
  asyncHandler(controller.breakdown),
);

aiRouter.post(
  '/overload',
  validate(z.object({ weekStart: daySchema.optional() })),
  asyncHandler(controller.overload),
);

aiRouter.post(
  '/diary-synthesis',
  validate(z.object({ question: z.string().trim().min(3).max(500), days: z.number().int().min(3).max(90).optional() })),
  asyncHandler(controller.diarySynthesis),
);

aiRouter.post('/quiz', validate(quizGenerateSchema), asyncHandler(controller.generateQuiz));
aiRouter.post(
  '/quiz/save',
  validate(
    z.object({
      noteId: idSchema,
      title: z.string().min(1).max(200),
      difficulty: z.string().max(20),
      questions: z
        .array(
          z.object({
            prompt: z.string().min(1),
            options: z.array(z.string()).length(4),
            correctIndex: z.number().int().min(0).max(3),
            explanation: z.string().default(''),
            sourceSnippet: z.string().default(''),
          }),
        )
        .min(1),
    }),
  ),
  asyncHandler(controller.saveQuiz),
);

aiRouter.post('/note-digest', validate(z.object({ noteId: idSchema })), asyncHandler(controller.digestNote));
aiRouter.post(
  '/note-digest/apply',
  validate(
    z.object({
      noteId: idSchema,
      tldr: z.string().max(4000),
      keywords: z.array(z.object({ term: z.string(), definition: z.string() })).max(40),
    }),
  ),
  asyncHandler(controller.applyDigest),
);

aiRouter.post(
  '/flashcards/save',
  validate(
    z.object({
      noteId: idSchema,
      cards: z.array(z.object({ front: z.string().min(1), back: z.string().min(1) })).min(1).max(50),
    }),
  ),
  asyncHandler(controller.saveFlashcards),
);

aiRouter.post('/media-recommend', validate(mediaRecommendSchema), asyncHandler(controller.recommendMedia));
aiRouter.get('/semantic-search', validate(searchQuerySchema, 'query'), asyncHandler(controller.semanticSearch));
aiRouter.post('/note-links', validate(z.object({ noteId: idSchema })), asyncHandler(controller.noteLinks));
aiRouter.post('/reindex', asyncHandler(controller.reindex));

aiRouter.get('/insights', asyncHandler(controller.listInsights));
aiRouter.post(
  '/insights',
  validate(
    z.object({
      kind: z.string().min(1).max(40),
      title: z.string().min(1).max(200),
      content: z.unknown(),
    }),
  ),
  asyncHandler(controller.saveInsight),
);