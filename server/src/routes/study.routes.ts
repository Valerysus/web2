import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler.js';
import { validate } from '../middleware/validate.js';
import { upload } from '../middleware/upload.js';
import { idSchema } from '../schemas/common.js';
import { noteSchema, noteUpdateSchema, subjectSchema, topicSchema } from '../schemas/study.js';
import * as controller from '../controllers/study.controller.js';

export const studyRouter = Router();

studyRouter.get('/subjects', asyncHandler(controller.listSubjects));
studyRouter.post('/subjects', validate(subjectSchema), asyncHandler(controller.createSubject));
studyRouter.get(
  '/subjects/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.getSubject),
);
studyRouter.patch(
  '/subjects/:id',
  validate(z.object({ id: idSchema }), 'params'),
  validate(subjectSchema.partial()),
  asyncHandler(controller.updateSubject),
);
studyRouter.delete(
  '/subjects/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.deleteSubject),
);

studyRouter.post('/topics', validate(topicSchema), asyncHandler(controller.createTopic));
studyRouter.delete(
  '/topics/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.deleteTopic),
);

studyRouter.get('/notes', asyncHandler(controller.listNotes));
studyRouter.post('/notes', validate(noteSchema), asyncHandler(controller.createNote));
studyRouter.get(
  '/notes/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.getNote),
);
studyRouter.patch(
  '/notes/:id',
  validate(z.object({ id: idSchema }), 'params'),
  validate(noteUpdateSchema),
  asyncHandler(controller.updateNote),
);
studyRouter.delete(
  '/notes/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.deleteNote),
);

studyRouter.post(
  '/notes/:id/attachments',
  validate(z.object({ id: idSchema }), 'params'),
  upload.single('file'),
  asyncHandler(controller.uploadAttachment),
);
studyRouter.delete(
  '/attachments/:id',
  validate(z.object({ id: idSchema }), 'params'),
  asyncHandler(controller.deleteAttachment),
);