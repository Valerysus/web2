import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler.js';
import { validate } from '../middleware/validate.js';
import { categorySchema, createTaskSchema, moveTaskSchema, taskQuerySchema, updateTaskSchema } from '../schemas/task.js';
import { daySchema, idSchema } from '../schemas/common.js';
import * as controller from '../controllers/task.controller.js';

export const taskRouter = Router();

taskRouter.get('/', validate(taskQuerySchema, 'query'), asyncHandler(controller.list));
taskRouter.post('/', validate(createTaskSchema), asyncHandler(controller.create));

taskRouter.get(
  '/calendar',
  validate(z.object({ from: daySchema, to: daySchema }), 'query'),
  asyncHandler(controller.calendar),
);

taskRouter.get('/categories', asyncHandler(controller.listCategories));
taskRouter.post('/categories', validate(categorySchema), asyncHandler(controller.createCategory));
taskRouter.patch(
  '/categories/:id',
  validate(z.object({ id: idSchema }), 'params'),
  validate(categorySchema.partial()),
  asyncHandler(controller.updateCategory),
);
taskRouter.delete(
  '/categories/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.deleteCategory),
);

taskRouter.get('/:id', validate(z.object({ id: idSchema }), 'params'), asyncHandler(controller.get));
taskRouter.patch(
  '/:id',
  validate(z.object({ id: idSchema }), 'params'),
  validate(updateTaskSchema),
  asyncHandler(controller.update),
);
taskRouter.patch(
  '/:id/move',
  validate(z.object({ id: idSchema }), 'params'),
  validate(moveTaskSchema),
  asyncHandler(controller.move),
);
taskRouter.delete(
  '/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.remove),
);
taskRouter.patch(
  '/:id/subtasks/:subtaskId',
  validate(z.object({ id: idSchema, subtaskId: idSchema }), 'params'),
  validate(z.object({ isDone: z.boolean() })),
  asyncHandler(controller.toggleSubtask),
);