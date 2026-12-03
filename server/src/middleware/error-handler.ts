import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/http-error.js';
import { isProd } from '../lib/env.js';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Ендпоінт не знайдено' });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message, details: error.details });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Помилка валідації даних', details: error.flatten().fieldErrors });
    return;
  }

  const message = error instanceof Error ? error.message : 'Невідома помилка';
  console.error('[server] Необроблена помилка:', error);

  res.status(500).json({
    error: 'Внутрішня помилка сервера',
    ...(isProd ? {} : { details: message }),
  });
}