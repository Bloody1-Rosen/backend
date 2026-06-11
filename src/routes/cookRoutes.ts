import { Router } from 'express';
import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';
import { verifyToken, requireRole, requireLocation } from '../middleware/auth.js';

const router = Router();
router.use(verifyToken, requireRole(['COOK']), requireLocation);

router.get('/orders', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const orders = await prisma.order.findMany({
    where:   { locationId, status: { in: ['PENDING', 'PREPARING'] } },
    include: { items: { include: { menuItem: { select: { name: true } } } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json(orders);
});

router.patch('/orders/:id/done', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const id = parseInt(String(req.params['id'] ?? '0'));
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.locationId !== locationId) {
    res.status(403).json({ error: 'Order not found in your location.' });
    return;
  }
  const updated = await prisma.order.update({ where: { id }, data: { status: 'DONE' } });
  res.json(updated);
});

router.get('/menu', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const items = await prisma.menuItem.findMany({ where: { locationId } });
  res.json(items);
});

router.delete('/menu/:id', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const id = parseInt(String(req.params['id'] ?? '0'));
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item || item.locationId !== locationId) {
    res.status(403).json({ error: 'Menu item not found in your location.' });
    return;
  }
  await prisma.menuItem.delete({ where: { id } });
  res.json({ message: 'Menu item deleted.' });
});

export default router;
