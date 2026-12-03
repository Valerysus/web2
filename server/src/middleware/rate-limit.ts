import rateLimit from 'express-rate-limit';
import type { Request } from 'express';

const keyByUserOrIp = (req: Request): string => req.user?.id ?? req.ip ?? 'anonymous';

/** Загальний ліміт для API. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: keyByUserOrIp,
  message: { error: 'Забагато запитів. Спробуйте за кілька хвилин.' },
});

/** Окремий, жорсткіший ліміт для дорогих ШІ-викликів. */
export const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: keyByUserOrIp,
  message: { error: 'Ліміт ШІ-запитів вичерпано (20 за 10 хвилин). Спробуйте пізніше.' },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Забагато спроб входу. Спробуйте пізніше.' },
});