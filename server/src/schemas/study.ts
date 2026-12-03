import { z } from 'zod';
import { idSchema } from './common.js';

export const subjectSchema = z.object({
  title: z.string().trim().min(1, "Назва обов'язкова").max(120),
  description: z.string().trim().max(2000).nullable().optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#7C5CFC'),
});

export const topicSchema = z.object({
  subjectId: idSchema,
  title: z.string().trim().min(1, "Назва обов'язкова").max(160),
});

export const noteSchema = z.object({
  topicId: idSchema,
  title: z.string().trim().min(1, "Назва обов'язкова").max(200),
  contentMd: z.string().max(200_000).default(''),
});

export const noteUpdateSchema = noteSchema.partial().extend({
  tldr: z.string().max(4000).nullable().optional(),
  keywords: z
    .array(z.object({ term: z.string().min(1).max(80), definition: z.string().min(1).max(600) }))
    .max(40)
    .optional(),
});

export const quizGenerateSchema = z.object({
  noteId: idSchema,
  questionCount: z.number().int().min(3).max(15).default(5),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).default('MEDIUM'),
});

export const quizSubmitSchema = z.object({
  answers: z.array(z.number().int().min(0).max(10)),
});

export const flashcardSchema = z.object({
  front: z.string().trim().min(1, "Питання обов'язкове").max(500),
  back: z.string().trim().min(1, "Відповідь обов'язкова").max(2000),
  noteId: z.string().nullable().optional(),
});

export const flashcardReviewSchema = z.object({
  quality: z.number().int().min(0).max(5),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2, 'Мінімум 2 символи').max(200),
  limit: z.coerce.number().int().min(1).max(30).default(10),
});

export type SubjectInput = z.infer<typeof subjectSchema>;
export type NoteInput = z.infer<typeof noteSchema>;