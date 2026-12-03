import { describe, expect, it } from 'vitest';
import { isDue, MIN_EASE, scheduleNextReview, type SrsState } from './srs.js';

const NOW = new Date('2026-03-10T09:00:00.000Z');
const fresh: SrsState = { easeFactor: 2.5, intervalDays: 0, repetitions: 0 };

describe('SM-2 інтервальне повторення', () => {
  it('перше успішне повторення дає інтервал 1 день', () => {
    const result = scheduleNextReview(fresh, 5, NOW);
    expect(result.repetitions).toBe(1);
    expect(result.intervalDays).toBe(1);
    expect(result.dueDate.toISOString()).toBe('2026-03-11T09:00:00.000Z');
  });

  it('друге успішне повторення дає інтервал 6 днів', () => {
    const first = scheduleNextReview(fresh, 4, NOW);
    const second = scheduleNextReview(first, 4, NOW);
    expect(second.repetitions).toBe(2);
    expect(second.intervalDays).toBe(6);
  });

  it('третє повторення множить інтервал на ease factor', () => {
    let state = scheduleNextReview(fresh, 5, NOW);
    state = scheduleNextReview(state, 5, NOW);
    const third = scheduleNextReview(state, 5, NOW);
    expect(third.repetitions).toBe(3);
    expect(third.intervalDays).toBe(Math.round(6 * third.easeFactor));
    expect(third.intervalDays).toBeGreaterThan(6);
  });

  it('провал (quality < 3) обнуляє серію та повторює сьогодні', () => {
    let state = scheduleNextReview(fresh, 5, NOW);
    state = scheduleNextReview(state, 5, NOW);
    const failed = scheduleNextReview(state, 1, NOW);

    expect(failed.repetitions).toBe(0);
    expect(failed.intervalDays).toBe(0);
    expect(failed.dueDate.getTime()).toBe(NOW.getTime());
    expect(failed.easeFactor).toBeLessThan(state.easeFactor);
  });

  it('ease factor ніколи не падає нижче 1.3', () => {
    let state: SrsState = { easeFactor: 1.4, intervalDays: 10, repetitions: 4 };
    for (let i = 0; i < 10; i += 1) {
      state = scheduleNextReview(state, 0, NOW);
    }
    expect(state.easeFactor).toBe(MIN_EASE);
  });

  it('ease factor не перевищує верхню межу', () => {
    let state: SrsState = { easeFactor: 2.7, intervalDays: 10, repetitions: 4 };
    for (let i = 0; i < 10; i += 1) {
      state = scheduleNextReview(state, 5, NOW);
    }
    expect(state.easeFactor).toBeLessThanOrEqual(2.8);
  });

  it('оцінка 3 (ледве згадав) не обнуляє серію', () => {
    const result = scheduleNextReview({ easeFactor: 2.5, intervalDays: 6, repetitions: 2 }, 3, NOW);
    expect(result.repetitions).toBe(3);
    expect(result.intervalDays).toBeGreaterThan(0);
  });

  it('isDue враховує межу часу', () => {
    expect(isDue(new Date(NOW.getTime() - 1000), NOW)).toBe(true);
    expect(isDue(NOW, NOW)).toBe(true);
    expect(isDue(new Date(NOW.getTime() + 1000), NOW)).toBe(false);
  });
});