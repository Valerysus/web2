import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { extractJson } from './guard.js';
import { cosineSimilarity, localEmbedding } from './local.provider.js';
import { stem, stemTokens, tokenize } from './text.js';
import { rankByBm25 } from '../services/search.js';

describe('Парсер JSON-відповідей моделі', () => {
  it('читає чистий JSON', () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
  });

  it('знімає markdown-обгортку', () => {
    expect(extractJson('```json\n{"a":2}\n```')).toEqual({ a: 2 });
  });

  it('витягує JSON із тексту навколо', () => {
    expect(extractJson('Ось результат: {"a":3} — готово')).toEqual({ a: 3 });
  });

  it('кидає помилку, якщо JSON немає', () => {
    expect(() => extractJson('нічого')).toThrow();
  });

  it('валідація схеми відсіює некоректні дані', () => {
    const schema = z.object({ estimateMinutes: z.number().int().positive() });
    expect(schema.safeParse(extractJson('{"estimateMinutes": 45}')).success).toBe(true);
    expect(schema.safeParse(extractJson('{"estimateMinutes": "багато"}')).success).toBe(false);
  });
});

describe('Токенізація та стемінг', () => {
  it('відкидає короткі слова та стоп-слова', () => {
    expect(tokenize('я і ти алгоритм для задачі')).toEqual(['алгоритм', 'задачі']);
  });

  it('зводить відмінкові форми до однієї основи', () => {
    expect(stem('транзитивна')).toBe(stem('транзитивних'));
    expect(stem('індекси')).toBe(stem('індексів'));
  });

  it('stemTokens працює на тексті', () => {
    expect(stemTokens('Нормальні форми')).toEqual(['нормальн', 'форм']);
  });
});

describe('Локальні embeddings', () => {
  it('вектор нормалізований', () => {
    const vector = localEmbedding('алгоритми сортування масивів');
    const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
    expect(norm).toBeCloseTo(1, 5);
  });

  it('схожі тексти ближчі, ніж різні', () => {
    const base = localEmbedding('бінарний пошук у відсортованому масиві');
    const similar = localEmbedding('бінарний пошук масиву алгоритм');
    const different = localEmbedding('історія кіно та музики двадцятого століття');

    expect(cosineSimilarity(base, similar)).toBeGreaterThan(cosineSimilarity(base, different));
  });
});

describe('BM25-ранжування конспектів', () => {
  const documents = [
    {
      id: 'normalization',
      title: 'Нормальні форми: 1НФ, 2НФ, 3НФ',
      body: 'Транзитивна залежність виникає, коли неключовий атрибут залежить від іншого неключового.',
    },
    {
      id: 'indexes',
      title: 'Індекси: B-tree та складений індекс',
      body: 'Складений індекс працює за правилом найлівішого префікса.',
    },
    {
      id: 'trees',
      title: 'Бінарне дерево пошуку',
      body: 'Висота дерева визначає складність операцій пошуку та вставки.',
    },
  ];

  it('ставить релевантний документ першим', () => {
    const ranked = rankByBm25('транзитивна залежність', documents);
    expect(ranked[0].id).toBe('normalization');
    expect(ranked[0].score).toBeGreaterThan(0);
  });

  it('враховує вагу заголовка', () => {
    const ranked = rankByBm25('бінарне дерево', documents);
    expect(ranked[0].id).toBe('trees');
  });

  it('повертає нульові оцінки для невідомих термінів', () => {
    const ranked = rankByBm25('квантова хромодинаміка', documents);
    expect(ranked.every((item) => item.score === 0)).toBe(true);
  });

  it('не падає на порожньому списку', () => {
    expect(rankByBm25('запит', [])).toEqual([]);
  });
});