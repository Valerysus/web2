import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { HttpError } from '../lib/http-error.js';

type Source = 'body' | 'query' | 'params';

/**
 * Валідує та нормалізує вхідні дані. Результат замінює оригінальне значення,
 * тому контролери отримують уже типізовані й приведені дані.
 */
export function validate(schema: ZodTypeAny, source: Source = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(HttpError.badRequest('Помилка валідації даних', formatZodError(result.error)));
      return;
    }
    // query/params у Express доступні лише для читання — зберігаємо нормалізовані дані окремо.
    if (source === 'body') req.body = result.data;
    else Object.defineProperty(req, source, { value: result.data, writable: true, configurable: true });
    next();
  };
}

export function formatZodError(error: ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}