import { stemTokens, termFrequency } from '../ai/text.js';

export interface SearchDocument {
  id: string;
  title: string;
  body: string;
}

export interface RankedDocument {
  id: string;
  score: number;
}

const K1 = 1.4;
const B = 0.72;
const TITLE_WEIGHT = 2.5;

/**
 * BM25-ранжування: для офлайн-режиму дає значно точніші результати,
 * ніж hash-embeddings, бо враховує рідкість термінів (IDF) і довжину документа.
 */
export function rankByBm25(query: string, documents: SearchDocument[]): RankedDocument[] {
  if (!documents.length) return [];

  const queryTerms = [...new Set(stemTokens(query))];
  if (!queryTerms.length) return documents.map((document) => ({ id: document.id, score: 0 }));

  const prepared = documents.map((document) => {
    const titleTokens = stemTokens(document.title);
    const bodyTokens = stemTokens(document.body);
    return {
      id: document.id,
      titleFrequencies: termFrequency(titleTokens),
      bodyFrequencies: termFrequency(bodyTokens),
      length: bodyTokens.length + titleTokens.length * TITLE_WEIGHT,
    };
  });

  const averageLength =
    prepared.reduce((sum, document) => sum + document.length, 0) / prepared.length || 1;

  const documentFrequency = new Map<string, number>();
  for (const term of queryTerms) {
    const count = prepared.filter(
      (document) => document.titleFrequencies.has(term) || document.bodyFrequencies.has(term),
    ).length;
    documentFrequency.set(term, count);
  }

  const total = prepared.length;

  return prepared
    .map((document) => {
      let score = 0;

      for (const term of queryTerms) {
        const df = documentFrequency.get(term) ?? 0;
        if (df === 0) continue;

        const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5));
        const titleTf = document.titleFrequencies.get(term) ?? 0;
        const bodyTf = document.bodyFrequencies.get(term) ?? 0;
        const weightedTf = bodyTf + titleTf * TITLE_WEIGHT;

        if (weightedTf === 0) continue;

        const denominator = weightedTf + K1 * (1 - B + (B * document.length) / averageLength);
        score += idf * ((weightedTf * (K1 + 1)) / denominator);
      }

      return { id: document.id, score: Number(score.toFixed(4)) };
    })
    .sort((a, b) => b.score - a.score);
}

/** Нормалізує оцінки до 0..1 для змішування з косинусною близькістю. */
export function normalizeScores(ranked: RankedDocument[]): Map<string, number> {
  const max = Math.max(...ranked.map((item) => item.score), 0);
  const map = new Map<string, number>();
  for (const item of ranked) {
    map.set(item.id, max > 0 ? item.score / max : 0);
  }
  return map;
}