import { env } from '../lib/env.js';
import { LocalProvider } from './local.provider.js';
import { OpenAiProvider } from './openai.provider.js';
import type { AiProvider } from './types.js';

let cached: AiProvider | null = null;

/** Фабрика провайдера: єдина точка вибору реалізації ШІ. */
export function getAiProvider(): AiProvider {
  if (cached) return cached;

  if (env.AI_PROVIDER === 'openai' && env.AI_API_KEY.trim()) {
    cached = new OpenAiProvider();
  } else {
    cached = new LocalProvider();
  }

  return cached;
}

export function isAiConfigured(): boolean {
  return getAiProvider().name !== 'local';
}

/** Для тестів: скидання закешованого провайдера. */
export function resetAiProvider(): void {
  cached = null;
}