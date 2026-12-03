import type { ZodTypeAny, z } from 'zod';
import { env } from '../lib/env.js';
import { buildCacheKey, readCache, writeCache } from './cache.js';
import { getAiProvider } from './provider.js';
import type { StructuredRequest, StructuredResult } from './types.js';

/** Витягує JSON навіть якщо модель обгорнула його в ```json ... ``` */
export function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error("У відповіді немає JSON-об'єкта");
    return JSON.parse(candidate.slice(start, end + 1));
  }
}

/**
 * Головний конвеєр ШІ: кеш → модель (з повторною спробою) → fallback.
 * Гарантує, що виклик завжди повертає валідні дані за схемою.
 */
export async function runStructured<T extends ZodTypeAny>(
  request: StructuredRequest<T>,
): Promise<StructuredResult<z.infer<T>>> {
  const provider = getAiProvider();
  const cacheKey = buildCacheKey(request.kind, provider.model, {
    system: request.system,
    user: request.user,
  });

  if (request.cacheable) {
    const cached = await readCache<z.infer<T>>(cacheKey);
    if (cached) {
      const parsed = request.schema.safeParse(cached);
      if (parsed.success) {
        return { data: parsed.data, source: 'cache', attempts: 0 };
      }
    }
  }

  if (provider.name === 'local') {
    return { data: request.fallback(), source: 'fallback', attempts: 0 };
  }

  const maxAttempts = env.AI_MAX_RETRIES + 1;
  let lastError = '';

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const repair =
        attempt > 1
          ? `\n\nПопередня відповідь була невалідною (${lastError}). Поверни ЛИШЕ коректний JSON за схемою.`
          : '';

      const raw = await provider.complete(
        [
          { role: 'system', content: request.system },
          { role: 'user', content: request.user + repair },
        ],
        { temperature: request.temperature ?? 0.4 },
      );

      const parsed = request.schema.safeParse(extractJson(raw));
      if (!parsed.success) {
        lastError = parsed.error.issues
          .slice(0, 3)
          .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
          .join('; ');
        continue;
      }

      if (request.cacheable) await writeCache(cacheKey, request.kind, parsed.data);

      return { data: parsed.data, source: 'model', attempts: attempt };
    } catch (error) {
      lastError = (error as Error).message;
    }
  }

  console.warn(`[ai] ${request.kind}: модель недоступна, використано fallback. Причина: ${lastError}`);
  return {
    data: request.fallback(),
    source: 'fallback',
    attempts: maxAttempts,
    warning: 'ШІ тимчасово недоступний — показано локально обчислений результат.',
  };
}