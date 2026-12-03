import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';
import { scheduleNextReview } from './srs.js';

export async function listFlashcards(userId: string, filter: 'due' | 'all' = 'all') {
  const cards = await prisma.flashcard.findMany({
    where: {
      userId,
      ...(filter === 'due' ? { dueDate: { lte: new Date() } } : {}),
    },
    orderBy: { dueDate: 'asc' },
    include: { note: { select: { id: true, title: true } } },
  });

  return cards.map((card) => ({
    id: card.id,
    front: card.front,
    back: card.back,
    noteId: card.noteId,
    noteTitle: card.note?.title ?? null,
    easeFactor: card.easeFactor,
    intervalDays: card.intervalDays,
    repetitions: card.repetitions,
    dueDate: card.dueDate.toISOString(),
    lastReviewedAt: card.lastReviewedAt?.toISOString() ?? null,
  }));
}

export async function createFlashcards(
  userId: string,
  cards: { front: string; back: string; noteId?: string | null }[],
) {
  if (!cards.length) throw HttpError.badRequest('Немає карток для збереження');

  await prisma.flashcard.createMany({
    data: cards.map((card) => ({
      userId,
      front: card.front,
      back: card.back,
      noteId: card.noteId ?? null,
    })),
  });

  return listFlashcards(userId, 'all');
}

export async function reviewFlashcard(userId: string, cardId: string, quality: number) {
  const card = await prisma.flashcard.findFirst({ where: { id: cardId, userId } });
  if (!card) throw HttpError.notFound('Картку не знайдено');

  const next = scheduleNextReview(
    {
      easeFactor: card.easeFactor,
      intervalDays: card.intervalDays,
      repetitions: card.repetitions,
    },
    quality,
  );

  const updated = await prisma.flashcard.update({
    where: { id: cardId },
    data: {
      easeFactor: next.easeFactor,
      intervalDays: next.intervalDays,
      repetitions: next.repetitions,
      dueDate: next.dueDate,
      lastReviewedAt: new Date(),
    },
  });

  return {
    id: updated.id,
    easeFactor: updated.easeFactor,
    intervalDays: updated.intervalDays,
    repetitions: updated.repetitions,
    dueDate: updated.dueDate.toISOString(),
  };
}

export async function deleteFlashcard(userId: string, cardId: string): Promise<void> {
  const card = await prisma.flashcard.findFirst({ where: { id: cardId, userId } });
  if (!card) throw HttpError.notFound('Картку не знайдено');
  await prisma.flashcard.delete({ where: { id: cardId } });
}

export async function flashcardStats(userId: string) {
  const now = new Date();
  const [total, due, learned] = await Promise.all([
    prisma.flashcard.count({ where: { userId } }),
    prisma.flashcard.count({ where: { userId, dueDate: { lte: now } } }),
    prisma.flashcard.count({ where: { userId, repetitions: { gte: 3 } } }),
  ]);

  return { total, due, learned };
}