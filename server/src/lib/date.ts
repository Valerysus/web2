const DAY_MS = 86_400_000;

/** Нормалізує дату до 00:00 UTC — усі "денні" поля зберігаються однаково. */
export function startOfDayUtc(input: Date | string): Date {
  const date = typeof input === 'string' ? new Date(input) : input;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function parseDay(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error(`Очікується формат YYYY-MM-DD, отримано: ${value}`);
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

export function toDayString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Понеділок тижня, що містить дату (UTC). */
export function startOfWeekUtc(date: Date): Date {
  const day = startOfDayUtc(date);
  const weekday = (day.getUTCDay() + 6) % 7;
  return addDays(day, -weekday);
}

export function dayRange(date: Date): { gte: Date; lt: Date } {
  const start = startOfDayUtc(date);
  return { gte: start, lt: addDays(start, 1) };
}

export function todayUtc(): Date {
  return startOfDayUtc(new Date());
}