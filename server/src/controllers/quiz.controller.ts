import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth.js';
import * as quizService from '../services/quiz.service.js';
import * as flashcardService from '../services/flashcard.service.js';

export async function get(req: Request, res: Response): Promise<void> {
  res.json(await quizService.getQuiz(currentUser(req).id, req.params.id));
}

export async function submit(req: Request, res: Response): Promise<void> {
  const { answers } = req.body as { answers: number[] };
  res.json(await quizService.submitAttempt(currentUser(req).id, req.params.id, answers));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await quizService.deleteQuiz(currentUser(req).id, req.params.id);
  res.status(204).end();
}

export async function attempts(req: Request, res: Response): Promise<void> {
  res.json(await quizService.listAttempts(currentUser(req).id));
}

export async function listFlashcards(req: Request, res: Response): Promise<void> {
  const filter = req.query.filter === 'due' ? 'due' : 'all';
  res.json(await flashcardService.listFlashcards(currentUser(req).id, filter));
}

export async function createFlashcards(req: Request, res: Response): Promise<void> {
  const { cards } = req.body as { cards: { front: string; back: string; noteId?: string | null }[] };
  res.status(201).json(await flashcardService.createFlashcards(currentUser(req).id, cards));
}

export async function reviewFlashcard(req: Request, res: Response): Promise<void> {
  const { quality } = req.body as { quality: number };
  res.json(await flashcardService.reviewFlashcard(currentUser(req).id, req.params.id, quality));
}

export async function deleteFlashcard(req: Request, res: Response): Promise<void> {
  await flashcardService.deleteFlashcard(currentUser(req).id, req.params.id);
  res.status(204).end();
}

export async function flashcardStats(req: Request, res: Response): Promise<void> {
  res.json(await flashcardService.flashcardStats(currentUser(req).id));
}