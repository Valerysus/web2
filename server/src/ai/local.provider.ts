import { stemTokens } from './text.js';
import type { AiMessage, AiProvider } from './types.js';

/**
 * Офлайн-провайдер: не викликає зовнішні API.
 * Використовується, коли ключ не заданий — застосунок лишається повністю робочим,
 * а ШІ-функції працюють на детермінованих евристиках.
 */
export class LocalProvider implements AiProvider {
  readonly name = 'local';
  readonly model = 'heuristic-v1';

  async complete(_messages: AiMessage[]): Promise<string> {
    throw new Error('Локальний провайдер не генерує текст — використовується fallback-логіка');
  }

  async embed(text: string): Promise<number[] | null> {
    return localEmbedding(text);
  }
}

const DIMENSIONS = 256;

/**
 * Детермінований "хеш-embedding": кожна основа слова проєктується у фіксовані виміри.
 * Використовується як запасний сигнал; основний офлайн-пошук — BM25.
 */
export function localEmbedding(text: string): number[] {
  const vector = new Array<number>(DIMENSIONS).fill(0);
  const tokens = stemTokens(text);

  for (const token of tokens) {
    let hash = 2166136261;
    for (let i = 0; i < token.length; i += 1) {
      hash ^= token.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const index = Math.abs(hash) % DIMENSIONS;
    vector[index] += 1;
  }

  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  return norm === 0 ? vector : vector.map((value) => value / norm);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}