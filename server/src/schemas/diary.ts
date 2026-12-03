import { z } from 'zod';
import { daySchema } from './common.js';

export const diaryEntrySchema = z.object({
  date: daySchema,
  content: z.string().trim().max(20_000).default(''),
  mood: z.number().int().min(1).max(5).nullable().optional(),
  energy: z.number().int().min(1).max(5).nullable().optional(),
  summary: z.string().trim().max(2000).nullable().optional(),
  tomorrowPlan: z.string().trim().max(4000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
});

export const diaryQuerySchema = z.object({
  from: daySchema.optional(),
  to: daySchema.optional(),
  search: z.string().trim().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(60),
});

export type DiaryEntryInput = z.infer<typeof diaryEntrySchema>;