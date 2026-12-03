import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';
import { parseDay, startOfDayUtc, todayUtc } from '../lib/date.js';
import type { CreateTaskInput, UpdateTaskInput } from '../schemas/task.js';

const taskInclude = {
  category: { select: { id: true, name: true, color: true } },
  subtasks: { orderBy: { order: 'asc' } },
} satisfies Prisma.TaskInclude;

export type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

export async function listTasks(
  userId: string,
  query: {
    status?: string;
    priority?: string;
    categoryId?: string;
    search?: string;
    from?: string;
    to?: string;
    overdue?: string;
    sort: string;
    order: 'asc' | 'desc';
  },
): Promise<TaskWithRelations[]> {
  const where: Prisma.TaskWhereInput = { userId };

  if (query.status) where.status = query.status;
  if (query.priority) where.priority = query.priority;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.search) where.title = { contains: query.search };

  if (query.from || query.to) {
    where.scheduledDate = {
      ...(query.from ? { gte: parseDay(query.from) } : {}),
      ...(query.to ? { lte: parseDay(query.to) } : {}),
    };
  }

  if (query.overdue === 'true') {
    where.dueDate = { lt: todayUtc() };
    where.status = { not: 'DONE' };
  }

  return prisma.task.findMany({
    where,
    include: taskInclude,
    orderBy: [{ [query.sort]: query.order }, { createdAt: 'desc' }],
  });
}

export async function getTask(userId: string, taskId: string): Promise<TaskWithRelations> {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
    include: taskInclude,
  });
  if (!task) throw HttpError.notFound('Задачу не знайдено');
  return task;
}

export async function createTask(userId: string, input: CreateTaskInput): Promise<TaskWithRelations> {
  if (input.categoryId) await assertCategory(userId, input.categoryId);

  const lastTask = await prisma.task.findFirst({
    where: { userId, scheduledDate: input.scheduledDate ? parseDay(input.scheduledDate) : null },
    orderBy: { position: 'desc' },
    select: { position: true },
  });

  return prisma.task.create({
    data: {
      userId,
      title: input.title,
      description: input.description ?? null,
      status: input.status,
      priority: input.priority,
      categoryId: input.categoryId ?? null,
      dueDate: input.dueDate ? parseDay(input.dueDate) : null,
      scheduledDate: input.scheduledDate ? parseDay(input.scheduledDate) : null,
      estimateMinutes: input.estimateMinutes ?? null,
      progress: input.progress,
      position: (lastTask?.position ?? -1) + 1,
      completedAt: input.status === 'DONE' ? new Date() : null,
      subtasks: input.subtasks?.length
        ? {
            create: input.subtasks.map((subtask, index) => ({
              title: subtask.title,
              isDone: subtask.isDone,
              order: index,
            })),
          }
        : undefined,
    },
    include: taskInclude,
  });
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
): Promise<TaskWithRelations> {
  await getTask(userId, taskId);
  if (input.categoryId) await assertCategory(userId, input.categoryId);

  const data: Prisma.TaskUpdateInput = {};

  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.priority !== undefined) data.priority = input.priority;
  if (input.estimateMinutes !== undefined) data.estimateMinutes = input.estimateMinutes;
  if (input.actualMinutes !== undefined) data.actualMinutes = input.actualMinutes;
  if (input.progress !== undefined) data.progress = input.progress;
  if (input.dueDate !== undefined) data.dueDate = input.dueDate ? parseDay(input.dueDate) : null;
  if (input.scheduledDate !== undefined) {
    data.scheduledDate = input.scheduledDate ? parseDay(input.scheduledDate) : null;
  }
  if (input.categoryId !== undefined) {
    data.category = input.categoryId ? { connect: { id: input.categoryId } } : { disconnect: true };
  }
  if (input.status !== undefined) {
    data.status = input.status;
    data.completedAt = input.status === 'DONE' ? new Date() : null;
    if (input.status === 'DONE') data.progress = 100;
  }

  if (input.subtasks) {
    await prisma.subtask.deleteMany({ where: { taskId } });
    data.subtasks = {
      create: input.subtasks.map((subtask, index) => ({
        title: subtask.title,
        isDone: subtask.isDone,
        order: index,
      })),
    };
  }

  return prisma.task.update({ where: { id: taskId }, data, include: taskInclude });
}

export async function moveTask(
  userId: string,
  taskId: string,
  scheduledDate: string | null,
  position?: number,
): Promise<TaskWithRelations> {
  await getTask(userId, taskId);
  return prisma.task.update({
    where: { id: taskId },
    data: {
      scheduledDate: scheduledDate ? parseDay(scheduledDate) : null,
      ...(position !== undefined ? { position } : {}),
    },
    include: taskInclude,
  });
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  await getTask(userId, taskId);
  await prisma.task.delete({ where: { id: taskId } });
}

export async function toggleSubtask(
  userId: string,
  taskId: string,
  subtaskId: string,
  isDone: boolean,
): Promise<TaskWithRelations> {
  await getTask(userId, taskId);

  const subtask = await prisma.subtask.findFirst({ where: { id: subtaskId, taskId } });
  if (!subtask) throw HttpError.notFound('Підзадачу не знайдено');

  await prisma.subtask.update({ where: { id: subtaskId }, data: { isDone } });

  const subtasks = await prisma.subtask.findMany({ where: { taskId } });
  const done = subtasks.filter((item) => item.isDone).length;
  const progress = subtasks.length ? Math.round((done / subtasks.length) * 100) : 0;

  return prisma.task.update({
    where: { id: taskId },
    data: {
      progress,
      status: progress === 100 ? 'DONE' : progress > 0 ? 'IN_PROGRESS' : 'PLANNED',
      completedAt: progress === 100 ? new Date() : null,
    },
    include: taskInclude,
  });
}

async function assertCategory(userId: string, categoryId: string): Promise<void> {
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
  if (!category) throw HttpError.badRequest('Категорію не знайдено');
}

export async function listCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: { name: 'asc' },
    include: { _count: { select: { tasks: true } } },
  });
}

export async function createCategory(userId: string, input: { name: string; color: string }) {
  const existing = await prisma.category.findFirst({ where: { userId, name: input.name } });
  if (existing) throw HttpError.conflict('Категорія з такою назвою вже існує');
  return prisma.category.create({ data: { userId, ...input } });
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  input: { name?: string; color?: string },
) {
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
  if (!category) throw HttpError.notFound('Категорію не знайдено');
  return prisma.category.update({ where: { id: categoryId }, data: input });
}

export async function deleteCategory(userId: string, categoryId: string): Promise<void> {
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
  if (!category) throw HttpError.notFound('Категорію не знайдено');
  await prisma.category.delete({ where: { id: categoryId } });
}

/** Задачі для календаря: усе, що має scheduledDate або dueDate у діапазоні. */
export async function calendarTasks(userId: string, from: string, to: string) {
  const range = { gte: parseDay(from), lte: parseDay(to) };
  return prisma.task.findMany({
    where: {
      userId,
      OR: [{ scheduledDate: range }, { dueDate: range }],
    },
    include: taskInclude,
    orderBy: [{ scheduledDate: 'asc' }, { position: 'asc' }],
  });
}

export async function taskHistoryForAi(userId: string, limit = 12) {
  const tasks = await prisma.task.findMany({
    where: { userId, status: 'DONE', actualMinutes: { not: null } },
    orderBy: { completedAt: 'desc' },
    take: limit,
    select: { title: true, estimateMinutes: true, actualMinutes: true },
  });
  return tasks;
}

export function normalizeDay(date: Date): Date {
  return startOfDayUtc(date);
}