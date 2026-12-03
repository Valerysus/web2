import { z } from 'zod';

export const idSchema = z.string().min(1, "Ідентифікатор обов'язковий");
export const daySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Очікується формат YYYY-MM-DD');

export const taskStatusSchema = z.enum(['PLANNED', 'IN_PROGRESS', 'DONE']);
export const taskPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export const mediaTypeSchema = z.enum(['MOVIE', 'BOOK', 'GAME', 'VIDEO']);
export const mediaStatusSchema = z.enum(['PLANNED', 'IN_PROGRESS', 'DONE']);
export const mediaFormatSchema = z.enum(['PASSIVE', 'ACTIVE']);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type MediaType = z.infer<typeof mediaTypeSchema>;
export type MediaStatus = z.infer<typeof mediaStatusSchema>;
export type MediaFormat = z.infer<typeof mediaFormatSchema>;