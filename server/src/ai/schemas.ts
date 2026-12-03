import { z } from 'zod';

/**
 * Усі відповіді моделі проходять через ці схеми.
 * Жоден ШІ-результат не потрапляє в БД без валідації.
 */

export const taskBreakdownSchema = z.object({
  estimateMinutes: z.number().int().min(5).max(10_000),
  complexity: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  steps: z
    .array(
      z.object({
        title: z.string().min(3).max(200),
        minutes: z.number().int().min(5).max(600),
        rationale: z.string().max(400).default(''),
      }),
    )
    .min(1)
    .max(12),
  risks: z.array(z.string().max(300)).max(5).default([]),
});

export const overloadAnalysisSchema = z.object({
  overloaded: z.boolean(),
  loadPercent: z.number().int().min(0).max(400),
  conflicts: z
    .array(
      z.object({
        taskIds: z.array(z.string()).min(1).max(6),
        reason: z.string().max(400),
      }),
    )
    .max(8)
    .default([]),
  suggestions: z
    .array(
      z.object({
        taskId: z.string(),
        action: z.enum(['RESCHEDULE', 'SPLIT', 'DROP', 'KEEP']),
        toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null),
        reason: z.string().max(400),
      }),
    )
    .max(12)
    .default([]),
  summary: z.string().max(800),
});

export const diarySynthesisSchema = z.object({
  summary: z.string().max(1200),
  patterns: z.array(z.string().max(300)).max(8).default([]),
  fatigueFactors: z.array(z.string().max(300)).max(8).default([]),
  habitProgress: z.array(z.string().max(300)).max(8).default([]),
  recommendations: z.array(z.string().max(300)).max(8).default([]),
});

export const quizSchema = z.object({
  title: z.string().min(3).max(160),
  questions: z
    .array(
      z.object({
        prompt: z.string().min(5).max(600),
        options: z.array(z.string().min(1).max(300)).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanation: z.string().max(800).default(''),
        sourceSnippet: z.string().max(600).default(''),
      }),
    )
    .min(1)
    .max(15),
});

export const noteDigestSchema = z.object({
  tldr: z.string().min(10).max(2000),
  keywords: z
    .array(z.object({ term: z.string().min(1).max(80), definition: z.string().min(1).max(600) }))
    .max(30)
    .default([]),
  flashcards: z
    .array(z.object({ front: z.string().min(3).max(500), back: z.string().min(1).max(2000) }))
    .max(30)
    .default([]),
});

export const mediaRecommendationSchema = z.object({
  tasteProfile: z.array(z.string().max(300)).max(6).default([]),
  picks: z
    .array(
      z.object({
        mediaItemId: z.string().nullable().default(null),
        title: z.string().min(1).max(200),
        type: z.enum(['MOVIE', 'BOOK', 'GAME', 'VIDEO']),
        reason: z.string().max(600),
        criteria: z.array(z.string().max(120)).max(5).default([]),
      }),
    )
    .max(8),
  balanceNote: z.string().max(600),
});

export const noteLinksSchema = z.object({
  links: z
    .array(
      z.object({
        noteId: z.string(),
        title: z.string().max(200),
        relation: z.enum(['PREREQUISITE', 'RELATED', 'CONTRAST', 'EXAMPLE']),
        reason: z.string().max(400),
      }),
    )
    .max(10),
});

export type TaskBreakdown = z.infer<typeof taskBreakdownSchema>;
export type OverloadAnalysis = z.infer<typeof overloadAnalysisSchema>;
export type DiarySynthesis = z.infer<typeof diarySynthesisSchema>;
export type QuizPayload = z.infer<typeof quizSchema>;
export type NoteDigest = z.infer<typeof noteDigestSchema>;
export type MediaRecommendation = z.infer<typeof mediaRecommendationSchema>;
export type NoteLinks = z.infer<typeof noteLinksSchema>;

export const aiKindSchema = z.enum([
  'TASK_BREAKDOWN',
  'OVERLOAD',
  'DIARY_SYNTHESIS',
  'QUIZ',
  'NOTE_DIGEST',
  'MEDIA_RECOMMEND',
  'NOTE_LINKS',
]);

export type AiKind = z.infer<typeof aiKindSchema>;