import { env } from '../lib/env.js';
import type { AiMessage, AiProvider } from './types.js';

/**
 * Провайдер для будь-якого OpenAI-сумісного API (OpenAI, OpenRouter, Groq, Ollama).
 * Заміна провайдера = зміна AI_BASE_URL / AI_MODEL у .env.
 */
export class OpenAiProvider implements AiProvider {
  readonly name = 'openai';
  readonly model = env.AI_MODEL;

  constructor(
    private readonly apiKey: string = env.AI_API_KEY,
    private readonly baseUrl: string = env.AI_BASE_URL,
  ) {}

  private async request<T>(path: string, body: unknown): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS);

    try {
      const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`AI API ${response.status}: ${text.slice(0, 300)}`);
      }

      return (await response.json()) as T;
    } finally {
      clearTimeout(timeout);
    }
  }

  async complete(
    messages: AiMessage[],
    options: { temperature?: number; maxTokens?: number } = {},
  ): Promise<string> {
    const data = await this.request<{ choices: { message: { content: string } }[] }>(
      '/chat/completions',
      {
        model: this.model,
        messages,
        temperature: options.temperature ?? 0.4,
        max_tokens: options.maxTokens ?? 2000,
        response_format: { type: 'json_object' },
      },
    );

    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('Порожня відповідь моделі');
    return content;
  }

  async embed(text: string): Promise<number[] | null> {
    try {
      const data = await this.request<{ data: { embedding: number[] }[] }>('/embeddings', {
        model: env.AI_EMBEDDING_MODEL,
        input: text.slice(0, 8000),
      });
      return data.data?.[0]?.embedding ?? null;
    } catch (error) {
      console.warn('[ai] Embeddings недоступні:', (error as Error).message);
      return null;
    }
  }
}