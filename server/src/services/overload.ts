import { addDays, startOfDayUtc, startOfWeekUtc, toDayString } from '../lib/date.js';

export interface LoadTask {
  id: string;
  title: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  dueDate: Date | null;
  scheduledDate: Date | null;
  estimateMinutes: number | null;
  status: string;
}

export interface DayLoad {
  date: string;
  minutes: number;
  capacityMinutes: number;
  percent: number;
  taskIds: string[];
}

export interface OverloadReport {
  weekStart: string;
  capacityMinutesPerDay: number;
  totalMinutes: number;
  totalCapacity: number;
  loadPercent: number;
  overloaded: boolean;
  days: DayLoad[];
  conflicts: { taskIds: string[]; reason: string }[];
  suggestions: {
    taskId: string;
    action: 'RESCHEDULE' | 'SPLIT' | 'DROP' | 'KEEP';
    toDate: string | null;
    reason: string;
  }[];
  summary: string;
}

export const DEFAULT_DAILY_CAPACITY = 240;
const PRIORITY_WEIGHT: Record<string, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };

/**
 * Детермінований аналіз перевантаження тижня.
 * Використовується і як fallback для ШІ, і як джерело правди для KPI.
 */
export function analyzeWeekLoad(
  tasks: LoadTask[],
  weekStartInput: Date,
  capacityMinutesPerDay: number = DEFAULT_DAILY_CAPACITY,
): OverloadReport {
  const weekStart = startOfWeekUtc(weekStartInput);
  const active = tasks.filter((task) => task.status !== 'DONE');

  const days: DayLoad[] = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index);
    const key = toDayString(date);
    const dayTasks = active.filter((task) => {
      const anchor = task.scheduledDate ?? task.dueDate;
      return anchor ? toDayString(startOfDayUtc(anchor)) === key : false;
    });

    const minutes = dayTasks.reduce((sum, task) => sum + (task.estimateMinutes ?? 60), 0);
    return {
      date: key,
      minutes,
      capacityMinutes: capacityMinutesPerDay,
      percent: Math.round((minutes / capacityMinutesPerDay) * 100),
      taskIds: dayTasks.map((task) => task.id),
    };
  });

  const totalMinutes = days.reduce((sum, day) => sum + day.minutes, 0);
  const totalCapacity = capacityMinutesPerDay * 7;
  const loadPercent = Math.round((totalMinutes / totalCapacity) * 100);

  const conflicts = detectConflicts(active, weekStart);
  const suggestions = buildSuggestions(active, days, capacityMinutesPerDay);
  const overloaded = days.some((day) => day.percent > 100) || loadPercent > 100;

  return {
    weekStart: toDayString(weekStart),
    capacityMinutesPerDay,
    totalMinutes,
    totalCapacity,
    loadPercent,
    overloaded,
    days,
    conflicts,
    suggestions,
    summary: buildSummary(loadPercent, days, conflicts.length),
  };
}

function detectConflicts(tasks: LoadTask[], weekStart: Date): { taskIds: string[]; reason: string }[] {
  const conflicts: { taskIds: string[]; reason: string }[] = [];
  const weekEnd = addDays(weekStart, 7);

  const byDueDate = new Map<string, LoadTask[]>();
  for (const task of tasks) {
    if (!task.dueDate) continue;
    const due = startOfDayUtc(task.dueDate);
    if (due < weekStart || due >= weekEnd) continue;
    const key = toDayString(due);
    byDueDate.set(key, [...(byDueDate.get(key) ?? []), task]);
  }

  for (const [date, group] of byDueDate) {
    const heavy = group.filter((task) => task.priority === 'HIGH');
    if (group.length >= 3) {
      conflicts.push({
        taskIds: group.map((task) => task.id),
        reason: `${group.length} задачі мають дедлайн ${date} — високий ризик не встигнути.`,
      });
    } else if (heavy.length >= 2) {
      conflicts.push({
        taskIds: heavy.map((task) => task.id),
        reason: `Дві високопріоритетні задачі з дедлайном ${date} конкурують за один день.`,
      });
    }
  }

  return conflicts.slice(0, 8);
}

function buildSuggestions(
  tasks: LoadTask[],
  days: DayLoad[],
  capacity: number,
): OverloadReport['suggestions'] {
  const suggestions: OverloadReport['suggestions'] = [];
  const freeDays = days.filter((day) => day.percent < 70);

  const overloadedDays = days.filter((day) => day.percent > 100);
  for (const day of overloadedDays) {
    const dayTasks = tasks
      .filter((task) => day.taskIds.includes(task.id))
      .sort((a, b) => PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]);

    let excess = day.minutes - capacity;
    for (const task of dayTasks) {
      if (excess <= 0) break;
      const target = freeDays.find((free) => free.percent < 70);
      if (!target) break;

      const minutes = task.estimateMinutes ?? 60;
      suggestions.push({
        taskId: task.id,
        action: 'RESCHEDULE',
        toDate: target.date,
        reason: `Перенесення "${task.title}" на ${target.date} розвантажить ${day.date} на ${minutes} хв.`,
      });

      target.minutes += minutes;
      target.percent = Math.round((target.minutes / capacity) * 100);
      target.taskIds.push(task.id);
      excess -= minutes;
    }
  }

  for (const task of tasks) {
    if ((task.estimateMinutes ?? 0) > 180 && task.priority !== 'LOW') {
      suggestions.push({
        taskId: task.id,
        action: 'SPLIT',
        toDate: null,
        reason: `"${task.title}" триває понад 3 години — варто розбити на 2–3 сесії.`,
      });
    }
  }

  return suggestions.slice(0, 12);
}

function buildSummary(loadPercent: number, days: DayLoad[], conflictCount: number): string {
  const worst = [...days].sort((a, b) => b.percent - a.percent)[0];
  if (loadPercent > 130) {
    return `Тиждень перевантажений (${loadPercent}% від місткості). Найважчий день — ${worst.date} (${worst.percent}%). Варто перенести частину задач.`;
  }
  if (loadPercent > 100) {
    return `Навантаження трохи вище норми (${loadPercent}%). Зверніть увагу на ${worst.date}.`;
  }
  if (conflictCount > 0) {
    return `Загальне навантаження в нормі (${loadPercent}%), але є ${conflictCount} конфлікт(ів) дедлайнів.`;
  }
  return `Збалансований тиждень: ${loadPercent}% від доступної місткості. Є час на відпочинок.`;
}