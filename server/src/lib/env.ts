import { existsSync } from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

// .env може лежати як у корені монорепо, так і поруч із сервером.
for (const candidate of [path.resolve(process.cwd(), '.env'), path.resolve(process.cwd(), '../.env')]) {
  if (existsSync(candidate)) dotenv.config({ path: candidate });
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().default('file:./dev.db'),
  JWT_ACCESS_SECRET: z.string().min(8).default('dev-access-secret-change-me'),
  JWT_REFRESH_SECRET: z.string().min(8).default('dev-refresh-secret-change-me'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  PORT: z.coerce.number().int().positive().default(4000),
  // Render надає публічний URL у RENDER_EXTERNAL_URL — використовуємо його,
  // щоб CORS працював без ручного налаштування після деплою.
  CLIENT_ORIGIN: z
    .string()
    .default(process.env.RENDER_EXTERNAL_URL ?? 'http://localhost:5173'),
  UPLOAD_DIR: z.string().default('./uploads'),
  AI_PROVIDER: z.enum(['local', 'openai']).default('local'),
  AI_API_KEY: z.string().default(''),
  AI_BASE_URL: z.string().default('https://api.openai.com/v1'),
  AI_MODEL: z.string().default('gpt-4o-mini'),
  AI_EMBEDDING_MODEL: z.string().default('text-embedding-3-small'),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(25_000),
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(3).default(1),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Некоректні змінні оточення:', parsed.error.flatten().fieldErrors);
  throw new Error('Помилка конфігурації оточення');
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';