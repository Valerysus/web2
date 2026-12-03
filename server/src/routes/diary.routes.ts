import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler.js';
import { validate } from '../middleware/validate.js';
import { daySchema, idSchema } from '../schemas/common.js';
import { diaryEntrySchema, diaryQuerySchema } from '../schemas/diary.js';
import * as controller from '../controllers/diary.controller.js';

export const diaryRouter = Router();

diaryRouter.get('/', validate(diaryQuerySchema, 'query'), asyncHandler(controller.list));
diaryRouter.get('/streak', asyncHandler(controller.streak));
diaryRouter.get(
  '/:date',
  validate(z.object({ date: daySchema }), 'params'),
  asyncHandler(controller.getByDate),
);
diaryRouter.put('/', validate(diaryEntrySchema), asyncHandler(controller.upsert));
diaryRouter.delete(
  '/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.remove),
);