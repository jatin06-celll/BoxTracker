import type { NextFunction, Request, Response } from 'express';
import { clearDemoData, getDemoStatus, seedDemoData } from '../modules/demo/demo.service.js';

export async function getDemoStatusHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getDemoStatus(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function seedDemoHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await seedDemoData(req.user!.id);
    res.status(data.seeded ? 201 : 200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function clearDemoHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await clearDemoData(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
