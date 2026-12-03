import { describe, expect, it } from 'vitest';
import { analyzeWeekLoad, DEFAULT_DAILY_CAPACITY, type LoadTask } from './overload.js';

const WEEK_START = new Date('2026-03-09T00:00:00.000Z'); // понеділок

function task(overrides: Partial<LoadTask> & { id: string }): LoadTask {
  return {
    title: `Задача ${overrides.id}`,
    priority: 'MEDIUM',
    dueDate: null,
    scheduledDate: null,
    estimateMinutes: 60,
    status: 'PLANNED',
    ...overrides,
  };
}

describe('Виявлення перевантаження тижня', () => {
  it('порожній тиждень не перевантажений', () => {
    const report = analyzeWeekLoad([], WEEK_START);
    expect(report.overloaded).toBe(false);
    expect(report.loadPercent).toBe(0);
    expect(report.days).toHaveLength(7);
    expect(report.days[0].date).toBe('2026-03-09');
  });

  it('позначає день перевантаженим, якщо оцінки перевищують місткість', () => {
    const tasks = [
      task({ id: 'a', scheduledDate: WEEK_START, estimateMinutes: 200 }),
      task({ id: 'b', scheduledDate: WEEK_START, estimateMinutes: 200 }),
    ];

    const report = analyzeWeekLoad(tasks, WEEK_START, DEFAULT_DAILY_CAPACITY);
    const monday = report.days[0];

    expect(monday.minutes).toBe(400);
    expect(monday.percent).toBeGreaterThan(100);
    expect(report.overloaded).toBe(true);
  });

  it('ігнорує завершені задачі', () => {
    const tasks = [
      task({ id: 'done', scheduledDate: WEEK_START, estimateMinutes: 500, status: 'DONE' }),
      task({ id: 'open', scheduledDate: WEEK_START, estimateMinutes: 60 }),
    ];

    const report = analyzeWeekLoad(tasks, WEEK_START);
    expect(report.days[0].minutes).toBe(60);
    expect(report.overloaded).toBe(false);
  });

  it('використовує дедлайн, якщо дата планування не задана', () => {
    const tasks = [task({ id: 'due', dueDate: new Date('2026-03-11T00:00:00.000Z'), estimateMinutes: 90 })];
    const report = analyzeWeekLoad(tasks, WEEK_START);
    const wednesday = report.days[2];

    expect(wednesday.date).toBe('2026-03-11');
    expect(wednesday.minutes).toBe(90);
  });

  it('знаходить конфлікт, коли 3+ задачі мають один дедлайн', () => {
    const due = new Date('2026-03-12T00:00:00.000Z');
    const tasks = ['a', 'b', 'c'].map((id) => task({ id, dueDate: due }));

    const report = analyzeWeekLoad(tasks, WEEK_START);
    expect(report.conflicts).toHaveLength(1);
    expect(report.conflicts[0].taskIds).toHaveLength(3);
    expect(report.conflicts[0].reason).toContain('2026-03-12');
  });

  it('знаходить конфлікт двох високопріоритетних задач з одним дедлайном', () => {
    const due = new Date('2026-03-13T00:00:00.000Z');
    const tasks = [
      task({ id: 'a', dueDate: due, priority: 'HIGH' }),
      task({ id: 'b', dueDate: due, priority: 'HIGH' }),
    ];

    const report = analyzeWeekLoad(tasks, WEEK_START);
    expect(report.conflicts).toHaveLength(1);
  });

  it('пропонує перенести низькопріоритетну задачу з перевантаженого дня', () => {
    const tasks = [
      task({ id: 'high', scheduledDate: WEEK_START, estimateMinutes: 240, priority: 'HIGH' }),
      task({ id: 'low', scheduledDate: WEEK_START, estimateMinutes: 180, priority: 'LOW' }),
    ];

    const report = analyzeWeekLoad(tasks, WEEK_START, DEFAULT_DAILY_CAPACITY);
    const reschedule = report.suggestions.find((suggestion) => suggestion.action === 'RESCHEDULE');

    expect(reschedule).toBeDefined();
    expect(reschedule?.taskId).toBe('low');
    expect(reschedule?.toDate).not.toBeNull();
  });

  it('пропонує розбити задачу довшу за 3 години', () => {
    const tasks = [task({ id: 'big', scheduledDate: WEEK_START, estimateMinutes: 300, priority: 'HIGH' })];
    const report = analyzeWeekLoad(tasks, WEEK_START);

    expect(report.suggestions.some((suggestion) => suggestion.action === 'SPLIT')).toBe(true);
  });

  it('рахує відсоток навантаження від повної місткості тижня', () => {
    const tasks = [task({ id: 'a', scheduledDate: WEEK_START, estimateMinutes: 240 })];
    const report = analyzeWeekLoad(tasks, WEEK_START, 240);

    expect(report.totalCapacity).toBe(240 * 7);
    expect(report.loadPercent).toBe(Math.round((240 / (240 * 7)) * 100));
  });

  it('тиждень починається з понеділка незалежно від переданої дати', () => {
    const thursday = new Date('2026-03-12T00:00:00.000Z');
    const report = analyzeWeekLoad([], thursday);
    expect(report.weekStart).toBe('2026-03-09');
  });
});