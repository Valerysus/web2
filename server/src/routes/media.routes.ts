import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler.js';
import { validate } from '../middleware/validate.js';
import { idSchema } from '../schemas/common.js';
import { mediaItemSchema, mediaQuerySchema } from '../schemas/media.js';
import * as controller from '../controllers/media.controller.js';

export const mediaRouter = Router();

mediaRouter.get('/', validate(mediaQuerySchema, 'query'), asyncHandler(controller.list));
mediaRouter.get('/stats', asyncHandler(controller.stats));
mediaRouter.post('/', validate(mediaItemSchema), asyncHandler(controller.create));
mediaRouter.patch(
  '/:id',
  validate(z.object({ id: idSchema }), 'params'),
  validate(mediaItemSchema.partial()),
  asyncHandler(controller.update),
);
mediaRouter.delete(
  '/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.remove),
);