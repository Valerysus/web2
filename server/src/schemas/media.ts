import { z } from 'zod';
import { mediaFormatSchema, mediaStatusSchema, mediaTypeSchema } from './common.js';

export const mediaItemSchema = z.object({
  type: mediaTypeSchema,
  title: z.string().trim().min(1, "Назва обов'язкова").max(200),
  creator: z.string().trim().max(160).nullable().optional(),
  coverUrl: z.string().trim().url('Некоректне посилання').or(z.literal('')).nullable().optional(),
  status: mediaStatusSchema.default('PLANNED'),
  rating: z.number().int().min(1).max(10).nullable().optional(),
  review: z.string().trim().max(4000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  format: mediaFormatSchema.default('PASSIVE'),
  minutesEstimate: z.number().int().min(0).max(10_000).nullable().optional(),
});

export const mediaQuerySchema = z.object({
  type: mediaTypeSchema.optional(),
  status: mediaStatusSchema.optional(),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(['createdAt', 'rating', 'title']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const mediaRecommendSchema = z.object({
  mood: z.enum(['TIRED', 'ENERGISED', 'STRESSED', 'CURIOUS', 'BORED']).default('TIRED'),
  availableMinutes: z.number().int().min(15).max(600).default(90),
  tone: z.enum(['LIGHT', 'DEEP', 'FUN', 'CALM']).default('LIGHT'),
  limit: z.number().int().min(1).max(8).default(4),
});

export type MediaItemInput = z.infer<typeof mediaItemSchema>;