/**
 * Алгоритм інтервального повторення SM-2 (SuperMemo 2).
 * Чиста функція без побічних ефектів — легко тестувати.
 */

export interface SrsState {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
}

export interface SrsResult extends SrsState {
  dueDate: Date;
}

export const MIN_EASE = 1.3;
export const MAX_EASE = 2.8;

/**
 * @param quality оцінка пригадування 0..5 (0 — повний провал, 5 — ідеально)
 * @param now момент повторення (для детермінованих тестів)
 */
export function scheduleNextReview(state: SrsState, quality: number, now: Date = new Date()): SrsResult {
  const q = Math.max(0, Math.min(5, Math.round(quality)));

  let { easeFactor, intervalDays, repetitions } = state;

  if (q < 3) {
    // Провал: повторюємо сьогодні ж, серія обнуляється, складність зростає.
    repetitions = 0;
    intervalDays = 0;
    easeFactor = clampEase(easeFactor - 0.2);
  } else {
    easeFactor = clampEase(easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
    repetitions += 1;

    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.round(Math.max(1, intervalDays) * easeFactor);
  }

  const dueDate = new Date(now.getTime() + intervalDays * 86_400_000);
  return { easeFactor, intervalDays, repetitions, dueDate };
}

function clampEase(value: number): number {
  return Math.min(MAX_EASE, Math.max(MIN_EASE, Number(value.toFixed(2))));
}

/** Картка вважається "на сьогодні", якщо термін настав або минув. */
export function isDue(dueDate: Date, now: Date = new Date()): boolean {
  return dueDate.getTime() <= now.getTime();
}