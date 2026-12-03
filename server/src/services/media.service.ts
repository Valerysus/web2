import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';
import { parseJson, stringifyJson } from '../lib/json.js';
import type { MediaItemInput } from '../schemas/media.js';

export interface MediaDto {
  id: string;
  type: string;
  title: string;
  creator: string | null;
  coverUrl: string | null;
  status: string;
  rating: number | null;
  review: string | null;
  tags: string[];
  format: string;
  minutesEstimate: number | null;
  createdAt: string;
}

type MediaRow = Prisma.MediaItemGetPayload<Record<string, never>>;

export function toMediaDto(row: MediaRow): MediaDto {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    creator: row.creator,
    coverUrl: row.coverUrl,
    status: row.status,
    rating: row.rating,
    review: row.review,
    tags: parseJson<string[]>(row.tags, []),
    format: row.format,
    minutesEstimate: row.minutesEstimate,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listMedia(
  userId: string,
  query: { type?: string; status?: string; search?: string; sort: string; order: 'asc' | 'desc' },
): Promise<MediaDto[]> {
  const where: Prisma.MediaItemWhereInput = { userId };
  if (query.type) where.type = query.type;
  if (query.status) where.status = query.status;
  if (query.search) where.title = { contains: query.search };

  const rows = await prisma.mediaItem.findMany({
    where,
    orderBy: { [query.sort]: query.order },
  });

  return rows.map(toMediaDto);
}

export async function createMedia(userId: string, input: MediaItemInput): Promise<MediaDto> {
  const row = await prisma.mediaItem.create({
    data: {
      userId,
      type: input.type,
      title: input.title,
      creator: input.creator ?? null,
      coverUrl: input.coverUrl || null,
      status: input.status,
      rating: input.rating ?? null,
      review: input.review ?? null,
      tags: stringifyJson(input.tags),
      format: input.format,
      minutesEstimate: input.minutesEstimate ?? null,
    },
  });
  return toMediaDto(row);
}

export async function updateMedia(
  userId: string,
  mediaId: string,
  input: Partial<MediaItemInput>,
): Promise<MediaDto> {
  await assertMedia(userId, mediaId);

  const row = await prisma.mediaItem.update({
    where: { id: mediaId },
    data: {
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.creator !== undefined ? { creator: input.creator } : {}),
      ...(input.coverUrl !== undefined ? { coverUrl: input.coverUrl || null } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.rating !== undefined ? { rating: input.rating } : {}),
      ...(input.review !== undefined ? { review: input.review } : {}),
      ...(input.tags !== undefined ? { tags: stringifyJson(input.tags) } : {}),
      ...(input.format !== undefined ? { format: input.format } : {}),
      ...(input.minutesEstimate !== undefined ? { minutesEstimate: input.minutesEstimate } : {}),
    },
  });

  return toMediaDto(row);
}

export async function deleteMedia(userId: string, mediaId: string): Promise<void> {
  await assertMedia(userId, mediaId);
  await prisma.mediaItem.delete({ where: { id: mediaId } });
}

async function assertMedia(userId: string, mediaId: string) {
  const item = await prisma.mediaItem.findFirst({ where: { id: mediaId, userId } });
  if (!item) throw HttpError.notFound('Елемент медіатеки не знайдено');
  return item;
}

/** Агрегати для сторінки медіатеки: розподіл за типами й форматами. */
export async function mediaStats(userId: string) {
  const items = await prisma.mediaItem.findMany({ where: { userId } });

  const byType = new Map<string, number>();
  const byFormat = new Map<string, number>();
  let rated = 0;
  let ratingSum = 0;

  for (const item of items) {
    byType.set(item.type, (byType.get(item.type) ?? 0) + 1);
    byFormat.set(item.format, (byFormat.get(item.format) ?? 0) + 1);
    if (item.rating) {
      rated += 1;
      ratingSum += item.rating;
    }
  }

  return {
    total: items.length,
    byType: [...byType].map(([type, count]) => ({ type, count })),
    byFormat: [...byFormat].map(([format, count]) => ({ format, count })),
    averageRating: rated ? Number((ratingSum / rated).toFixed(1)) : null,
    inProgress: items.filter((item) => item.status === 'IN_PROGRESS').length,
  };
}