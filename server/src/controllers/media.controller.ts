import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth.js';
import * as mediaService from '../services/media.service.js';

export async function list(req: Request, res: Response): Promise<void> {
  res.json(await mediaService.listMedia(currentUser(req).id, req.query as never));
}

export async function stats(req: Request, res: Response): Promise<void> {
  res.json(await mediaService.mediaStats(currentUser(req).id));
}

export async function create(req: Request, res: Response): Promise<void> {
  res.status(201).json(await mediaService.createMedia(currentUser(req).id, req.body));
}

export async function update(req: Request, res: Response): Promise<void> {
  res.json(await mediaService.updateMedia(currentUser(req).id, req.params.id, req.body));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await mediaService.deleteMedia(currentUser(req).id, req.params.id);
  res.status(204).end();
}