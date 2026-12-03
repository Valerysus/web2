import type { ZodTypeAny, z } from 'zod';

export interface AiMessage {
  role: 'system' | 'user';
  content: string;
}

export interface AiProvider {
  readonly name: string;
  readonly model: string;
  /** Повертає сирий текст відповіді моделі (очікується JSON). */
  complete(messages: AiMessage[], options?: { temperature?: number; maxTokens?: number }): Promise<string>;
  /** Повертає векторне подання тексту або null, якщо провайдер не підтримує embeddings. */
  embed(text: string): Promise<number[] | null>;
}

export interface StructuredRequest<T extends ZodTypeAny> {
  kind: string;
  schema: T;
  system: string;
  user: string;
  /** Детермінований офлайн-результат, який використовується, якщо модель недоступна. */
  fallback: () => z.infer<T>;
  /** Кешування: якщо true — результат зберігається в AiCache за хешем входу. */
  cacheable?: boolean;
  temperature?: number;
}

export interface StructuredResult<T> {
  data: T;
  source: 'model' | 'cache' | 'fallback';
  attempts: number;
  warning?: string;
}