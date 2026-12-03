import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth.js';
import * as taskService from '../services/task.service.js';

export async function list(req: Request, res: Response): Promise<void> {
  const tasks = await taskService.listTasks(currentUser(req).id, req.query as never);
  res.json(tasks);
}

export async function get(req: Request, res: Response): Promise<void> {
  res.json(await taskService.getTask(currentUser(req).id, req.params.id));
}

export async function create(req: Request, res: Response): Promise<void> {
  res.status(201).json(await taskService.createTask(currentUser(req).id, req.body));
}

export async function update(req: Request, res: Response): Promise<void> {
  res.json(await taskService.updateTask(currentUser(req).id, req.params.id, req.body));
}

export async function move(req: Request, res: Response): Promise<void> {
  const { scheduledDate, position } = req.body as { scheduledDate: string | null; position?: number };
  res.json(await taskService.moveTask(currentUser(req).id, req.params.id, scheduledDate, position));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await taskService.deleteTask(currentUser(req).id, req.params.id);
  res.status(204).end();
}

export async function toggleSubtask(req: Request, res: Response): Promise<void> {
  const { isDone } = req.body as { isDone: boolean };
  res.json(
    await taskService.toggleSubtask(currentUser(req).id, req.params.id, req.params.subtaskId, isDone),
  );
}

export async function calendar(req: Request, res: Response): Promise<void> {
  const { from, to } = req.query as { from: string; to: string };
  res.json(await taskService.calendarTasks(currentUser(req).id, from, to));
}

export async function listCategories(req: Request, res: Response): Promise<void> {
  res.json(await taskService.listCategories(currentUser(req).id));
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  res.status(201).json(await taskService.createCategory(currentUser(req).id, req.body));
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  res.json(await taskService.updateCategory(currentUser(req).id, req.params.id, req.body));
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  await taskService.deleteCategory(currentUser(req).id, req.params.id);
  res.status(204).end();
}