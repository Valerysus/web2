import { format, isToday, isTomorrow, isYesterday, parseISO } from 'date-fns';
import { uk } from 'date-fns/locale';

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function todayKey(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function toDayKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function formatDay(value: string | null | undefined, pattern = 'd MMM yyyy'): string {
  if (!value) return '—';
  try {
    return format(parseISO(value), pattern, { locale: uk });
  } catch {
    return '—';
  }
}

export function formatRelativeDay(value: string | null | undefined): string {
  if (!value) return 'Без дати';
  const date = parseISO(value);
  if (isToday(date)) return 'Сьогодні';
  if (isTomorrow(date)) return 'Завтра';
  if (isYesterday(date)) return 'Учора';
  return format(date, 'd MMM', { locale: uk });
}

export function formatMinutes(minutes: number | null | undefined): string {
  if (!minutes) return '—';
  if (minutes < 60) return `${minutes} хв`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} год ${rest} хв` : `${hours} год`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export const STATUS_LABELS: Record<string, string> = {
  PLANNED: 'Планую',
  IN_PROGRESS: 'В процесі',
  DONE: 'Завершено',
};

export const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Низький',
  MEDIUM: 'Середній',
  HIGH: 'Високий',
};

export const MEDIA_TYPE_LABELS: Record<string, string> = {
  MOVIE: 'Фільм',
  BOOK: 'Книга',
  GAME: 'Гра',
  VIDEO: 'Відео',
};

export const MEDIA_FORMAT_LABELS: Record<string, string> = {
  PASSIVE: 'Пасивний',
  ACTIVE: 'Активний',
};

export const MOOD_LABELS: Record<number, string> = {
  1: 'Важко',
  2: 'Спадно',
  3: 'Нейтрально',
  4: 'Добре',
  5: 'Чудово',
};

export const ENERGY_LABELS: Record<number, string> = {
  1: 'Виснаження',
  2: 'Мало сил',
  3: 'Середньо',
  4: 'Бадьоро',
  5: 'Повно сил',
};

export const AI_SOURCE_LABELS: Record<string, string> = {
  model: 'Згенеровано ШІ',
  cache: 'З кешу',
  fallback: 'Локальний розрахунок',
};

export function statusTone(status: string): string {
  switch (status) {
    case 'DONE':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
    case 'IN_PROGRESS':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
    default:
      return 'bg-slate-500/10 text-slate-600 dark:text-slate-300';
  }
}

export function priorityTone(priority: string): string {
  switch (priority) {
    case 'HIGH':
      return 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
    case 'MEDIUM':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
    default:
      return 'bg-sky-500/10 text-sky-600 dark:text-sky-400';
  }
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}