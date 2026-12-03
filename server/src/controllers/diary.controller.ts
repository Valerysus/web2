import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth.js';
import * as diaryService from '../services/diary.service.js';

export async function list(req: Request, res: Response): Promise<void> {
  res.json(await diaryService.listEntries(currentUser(req).id, req.query as never));
}

export async function getByDate(req: Request, res: Response): Promise<void> {
  const entry = await diaryService.getEntryByDate(currentUser(req).id, req.params.date);
  res.json(entry);
}

export async function upsert(req: Request, res: Response): Promise<void> {
  res.json(await diaryService.upsertEntry(currentUser(req).id, req.body));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await diaryService.deleteEntry(currentUser(req).id, req.params.id);
  res.status(204).end();
}

export async function streak(req: Request, res: Response): Promise<void> {
  res.json({ streakDays: await diaryService.diaryStreak(currentUser(req).id) });
}