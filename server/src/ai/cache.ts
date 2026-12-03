import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';

/** Ключ кешу: однаковий вхід + модель + тип → один і той самий результат. */
export function buildCacheKey(kind: string, model: string, payload: unknown): string {
  return crypto
    .createHash('sha256')
    .update(`${kind}::${model}::${JSON.stringify(payload)}`)
    .digest('hex');
}

export async function readCache<T>(key: string): Promise<T | null> {
  const entry = await prisma.aiCache.findUnique({ where: { key } });
  if (!entry) return null;

  if (entry.expiresAt && entry.expiresAt.getTime() < Date.now()) {
    await prisma.aiCache.delete({ where: { key } }).catch(() => undefined);
    return null;
  }

  try {
    return JSON.parse(entry.payload) as T;
  } catch {
    return null;
  }
}

export async function writeCache(
  key: string,
  kind: string,
  payload: unknown,
  ttlDays = 30,
): Promise<void> {
  const expiresAt = new Date(Date.now() + ttlDays * 86_400_000);
  await prisma.aiCache
    .upsert({
      where: { key },
      create: { key, kind, payload: JSON.stringify(payload), expiresAt },
      update: { payload: JSON.stringify(payload), expiresAt },
    })
    .catch((error: unknown) => {
      console.warn('[ai] Не вдалося записати кеш:', (error as Error).message);
    });
}