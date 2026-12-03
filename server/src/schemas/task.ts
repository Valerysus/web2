import { z } from 'zod';
import { daySchema, taskPrioritySchema, taskStatusSchema } from './common.js';

export const subtaskInputSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Назва підзадачі обов'язкова").max(200),
  isDone: z.boolean().default(false),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Назва обов'язкова").max(200),
  description: z.string().trim().max(4000).optional().nullable(),
  status: taskStatusSchema.default('PLANNED'),
  priority: taskPrioritySchema.default('MEDIUM'),
  categoryId: z.string().nullable().optional(),
  dueDate: daySchema.nullable().optional(),
  scheduledDate: daySchema.nullable().optional(),
  estimateMinutes: z.number().int().min(0).max(10_000).nullable().optional(),
  progress: z.number().int().min(0).max(100).default(0),
  subtasks: z.array(subtaskInputSchema).max(50).optional(),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  actualMinutes: z.number().int().min(0).max(10_000).nullable().optional(),
});

export const moveTaskSchema = z.object({
  scheduledDate: daySchema.nullable(),
  position: z.number().int().min(0).optional(),
});

export const taskQuerySchema = z.object({
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  categoryId: z.string().optional(),
  search: z.string().trim().max(120).optional(),
  from: daySchema.optional(),
  to: daySchema.optional(),
  overdue: z.enum(['true', 'false']).optional(),
  sort: z.enum(['dueDate', 'priority', 'createdAt', 'position']).default('position'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Назва обов'язкова").max(60),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Очікується HEX-колір')
    .default('#7C5CFC'),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;