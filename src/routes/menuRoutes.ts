import { Router } from 'express';
import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';
import { verifyToken, requireRole, requireLocation } from '../middleware/auth.js';

const router = Router();

router.get('/:locationId', async (req: Request, res: Response) => {
  const locationId = parseInt(String(req.params['locationId'] ?? '0'));
  const items = await prisma.menuItem.findMany({
    where:   { locationId, isAvailable: true },
    orderBy: { category: 'asc' },
  });
  res.json(items);
});

router.post(
  '/',
  verifyToken,
  requireRole(['LOCATION_MANAGER', 'ADMIN']),
  requireLocation,
  async (req: Request, res: Response) => {
    const locationId = req.user!.locationId!;
    const { name, description, price, category } = req.body as {
      name: string; description?: string; price: number; category: string;
    };
    if (!name || !price || !category) {
      res.status(400).json({ error: 'name, price and category are required.' });
      return;
    }
    const item = await prisma.menuItem.create({
      data: { name, description, price, category, locationId },
    });
    res.status(201).json(item);
  }
);

router.patch(
  '/:id',
  verifyToken,
  requireRole(['LOCATION_MANAGER', 'ADMIN']),
  requireLocation,
  async (req: Request, res: Response) => {
    const locationId = req.user!.locationId!;
    const id = parseInt(String(req.params['id'] ?? '0'));
    const item = await prisma.menuItem.findUnique({ where: { id } });
    if (!item || item.locationId !== locationId) {
      res.status(403).json({ error: 'Item not found in your location.' });
      return;
    }
    const updated = await prisma.menuItem.update({ where: { id }, data: req.body });
    res.json(updated);
  }
);

export default router;
