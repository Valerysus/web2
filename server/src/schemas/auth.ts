import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Ім'я має містити щонайменше 2 символи").max(80),
  email: z.string().trim().toLowerCase().email('Некоректна електронна пошта'),
  password: z.string().min(8, 'Пароль має містити щонайменше 8 символів').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Некоректна електронна пошта'),
  password: z.string().min(1, 'Введіть пароль'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  avatarUrl: z.string().trim().url('Некоректне посилання').or(z.literal('')).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;