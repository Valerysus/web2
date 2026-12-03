import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth.js';
import { buildDashboard, globalSearch } from '../services/dashboard.service.js';

export async function dashboard(req: Request, res: Response): Promise<void> {
  res.json(await buildDashboard(currentUser(req).id));
}

export async function search(req: Request, res: Response): Promise<void> {
  const { q, limit } = req.query as unknown as { q: string; limit: number };
  res.json(await globalSearch(currentUser(req).id, q, limit));
}