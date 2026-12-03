import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';
import { parseDay, toDayString } from '../lib/date.js';
import { parseJson, stringifyJson } from '../lib/json.js';
import type { DiaryEntryInput } from '../schemas/diary.js';

export interface DiaryEntryDto {
  id: string;
  date: string;
  content: string;
  mood: number | null;
  energy: number | null;
  summary: string | null;
  tomorrowPlan: string | null;
  tags: string[];
  updatedAt: string;
}

type DiaryRow = Prisma.DiaryEntryGetPayload<Record<string, never>>;

export function toDiaryDto(row: DiaryRow): DiaryEntryDto {
  return {
    id: row.id,
    date: toDayString(row.date),
    content: row.content,
    mood: row.mood,
    energy: row.energy,
    summary: row.summary,
    tomorrowPlan: row.tomorrowPlan,
    tags: parseJson<string[]>(row.tags, []),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listEntries(
  userId: string,
  query: { from?: string; to?: string; search?: string; limit: number },
): Promise<DiaryEntryDto[]> {
  const where: Prisma.DiaryEntryWhereInput = { userId };

  if (query.from || query.to) {
    where.date = {
      ...(query.from ? { gte: parseDay(query.from) } : {}),
      ...(query.to ? { lte: parseDay(query.to) } : {}),
    };
  }
  if (query.search) where.content = { contains: query.search };

  const rows = await prisma.diaryEntry.findMany({
    where,
    orderBy: { date: 'desc' },
    take: query.limit,
  });

  return rows.map(toDiaryDto);
}

export async function getEntryByDate(userId: string, date: string): Promise<DiaryEntryDto | null> {
  const row = await prisma.diaryEntry.findUnique({
    where: { userId_date: { userId, date: parseDay(date) } },
  });
  return row ? toDiaryDto(row) : null;
}

export async function upsertEntry(userId: string, input: DiaryEntryInput): Promise<DiaryEntryDto> {
  const date = parseDay(input.date);

  const row = await prisma.diaryEntry.upsert({
    where: { userId_date: { userId, date } },
    create: {
      userId,
      date,
      content: input.content,
      mood: input.mood ?? null,
      energy: input.energy ?? null,
      summary: input.summary ?? null,
      tomorrowPlan: input.tomorrowPlan ?? null,
      tags: stringifyJson(input.tags),
    },
    update: {
      content: input.content,
      mood: input.mood ?? null,
      energy: input.energy ?? null,
      summary: input.summary ?? null,
      tomorrowPlan: input.tomorrowPlan ?? null,
      tags: stringifyJson(input.tags),
    },
  });

  return toDiaryDto(row);
}

export async function deleteEntry(userId: string, entryId: string): Promise<void> {
  const entry = await prisma.diaryEntry.findFirst({ where: { id: entryId, userId } });
  if (!entry) throw HttpError.notFound('Запис не знайдено');
  await prisma.diaryEntry.delete({ where: { id: entryId } });
}

/** Стрік: послідовні дні (від сьогодні назад), у які є запис щоденника. */
export async function diaryStreak(userId: string): Promise<number> {
  const entries = await prisma.diaryEntry.findMany({
    where: { userId },
    orderBy: { date: 'desc' },
    take: 400,
    select: { date: true },
  });

  const days = new Set(entries.map((entry) => toDayString(entry.date)));
  let streak = 0;
  const cursor = new Date();

  for (let i = 0; i < 400; i += 1) {
    const key = toDayString(new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate() - i)));
    if (days.has(key)) streak += 1;
    else if (i === 0) continue; // сьогодні ще можна не встигнути записати
    else break;
  }

  return streak;
}