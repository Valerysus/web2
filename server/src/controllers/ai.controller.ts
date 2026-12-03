import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth.js';
import * as aiService from '../services/ai.service.js';
import * as quizService from '../services/quiz.service.js';
import * as flashcardService from '../services/flashcard.service.js';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';

export async function breakdown(req: Request, res: Response): Promise<void> {
  res.json(await aiService.breakdownTask(currentUser(req).id, req.body));
}

export async function overload(req: Request, res: Response): Promise<void> {
  res.json(await aiService.analyzeOverload(currentUser(req).id, req.body?.weekStart));
}

export async function diarySynthesis(req: Request, res: Response): Promise<void> {
  res.json(await aiService.synthesizeDiary(currentUser(req).id, req.body));
}

export async function generateQuiz(req: Request, res: Response): Promise<void> {
  const result = await aiService.generateQuiz(currentUser(req).id, req.body);
  res.json(result);
}

/** Збереження згенерованого тесту — лише після підтвердження користувачем. */
export async function saveQuiz(req: Request, res: Response): Promise<void> {
  const { noteId, title, difficulty, questions } = req.body as {
    noteId: string;
    title: string;
    difficulty: string;
    questions: {
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
      sourceSnippet: string;
    }[];
  };

  const quiz = await quizService.saveQuiz(noteId, {
    title,
    difficulty,
    cacheKey: null,
    questions,
  });

  res.status(201).json({ id: quiz.id, title: quiz.title, questionCount: quiz.questions.length });
}

export async function digestNote(req: Request, res: Response): Promise<void> {
  res.json(await aiService.digestNote(currentUser(req).id, req.body.noteId));
}

/** Застосування TL;DR і словника до конспекту — після підтвердження. */
export async function applyDigest(req: Request, res: Response): Promise<void> {
  const { noteId, tldr, keywords } = req.body as {
    noteId: string;
    tldr: string;
    keywords: { term: string; definition: string }[];
  };

  const note = await prisma.note.findFirst({
    where: { id: noteId, topic: { subject: { userId: currentUser(req).id } } },
  });
  if (!note) throw HttpError.notFound('Конспект не знайдено');

  const updated = await prisma.note.update({
    where: { id: noteId },
    data: { tldr, keywords: JSON.stringify(keywords) },
  });

  res.json({ id: updated.id, tldr: updated.tldr });
}

export async function saveFlashcards(req: Request, res: Response): Promise<void> {
  const { noteId, cards } = req.body as {
    noteId: string;
    cards: { front: string; back: string }[];
  };

  res.status(201).json(
    await flashcardService.createFlashcards(
      currentUser(req).id,
      cards.map((card) => ({ ...card, noteId })),
    ),
  );
}

export async function recommendMedia(req: Request, res: Response): Promise<void> {
  res.json(await aiService.recommendMedia(currentUser(req).id, req.body));
}

export async function semanticSearch(req: Request, res: Response): Promise<void> {
  const { q, limit } = req.query as unknown as { q: string; limit: number };
  res.json(await aiService.semanticSearch(currentUser(req).id, q, limit));
}

export async function noteLinks(req: Request, res: Response): Promise<void> {
  res.json(await aiService.suggestNoteLinks(currentUser(req).id, req.body.noteId));
}

export async function reindex(req: Request, res: Response): Promise<void> {
  res.json(await aiService.reindexNotes(currentUser(req).id));
}

export async function listInsights(req: Request, res: Response): Promise<void> {
  const insights = await prisma.aiInsight.findMany({
    where: { userId: currentUser(req).id },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });
  res.json(insights);
}

export async function saveInsight(req: Request, res: Response): Promise<void> {
  const { kind, title, content } = req.body as { kind: string; title: string; content: unknown };
  const insight = await prisma.aiInsight.create({
    data: {
      userId: currentUser(req).id,
      kind,
      title,
      content: JSON.stringify(content),
      accepted: true,
    },
  });
  res.status(201).json(insight);
}