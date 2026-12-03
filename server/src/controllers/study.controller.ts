import fs from 'node:fs/promises';
import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth.js';
import { HttpError } from '../lib/http-error.js';
import * as studyService from '../services/study.service.js';
import { extractText } from '../services/attachment.service.js';

export async function listSubjects(req: Request, res: Response): Promise<void> {
  res.json(await studyService.listSubjects(currentUser(req).id));
}

export async function createSubject(req: Request, res: Response): Promise<void> {
  res.status(201).json(await studyService.createSubject(currentUser(req).id, req.body));
}

export async function updateSubject(req: Request, res: Response): Promise<void> {
  res.json(await studyService.updateSubject(currentUser(req).id, req.params.id, req.body));
}

export async function deleteSubject(req: Request, res: Response): Promise<void> {
  await studyService.deleteSubject(currentUser(req).id, req.params.id);
  res.status(204).end();
}

export async function getSubject(req: Request, res: Response): Promise<void> {
  res.json(await studyService.getSubjectTree(currentUser(req).id, req.params.id));
}

export async function createTopic(req: Request, res: Response): Promise<void> {
  res.status(201).json(await studyService.createTopic(currentUser(req).id, req.body));
}

export async function deleteTopic(req: Request, res: Response): Promise<void> {
  await studyService.deleteTopic(currentUser(req).id, req.params.id);
  res.status(204).end();
}

export async function listNotes(req: Request, res: Response): Promise<void> {
  const topicId = typeof req.query.topicId === 'string' ? req.query.topicId : undefined;
  res.json(await studyService.listNotes(currentUser(req).id, topicId));
}

export async function getNote(req: Request, res: Response): Promise<void> {
  res.json(await studyService.getNote(currentUser(req).id, req.params.id));
}

export async function createNote(req: Request, res: Response): Promise<void> {
  res.status(201).json(await studyService.createNote(currentUser(req).id, req.body));
}

export async function updateNote(req: Request, res: Response): Promise<void> {
  res.json(await studyService.updateNote(currentUser(req).id, req.params.id, req.body));
}

export async function deleteNote(req: Request, res: Response): Promise<void> {
  await studyService.deleteNote(currentUser(req).id, req.params.id);
  res.status(204).end();
}

export async function uploadAttachment(req: Request, res: Response): Promise<void> {
  const file = req.file;
  if (!file) throw HttpError.badRequest('Файл не отримано');

  const extractedText = await extractText(file.path, file.mimetype);

  const attachment = await studyService.addAttachment(currentUser(req).id, req.params.id, {
    filename: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    path: file.path,
    extractedText,
  });

  res.status(201).json({
    id: attachment.id,
    filename: attachment.filename,
    mimeType: attachment.mimeType,
    size: attachment.size,
    hasText: Boolean(attachment.extractedText),
  });
}

export async function deleteAttachment(req: Request, res: Response): Promise<void> {
  const attachment = await studyService.deleteAttachment(currentUser(req).id, req.params.id);
  await fs.unlink(attachment.storagePath).catch(() => undefined);
  res.status(204).end();
}