import { Router } from 'express';
import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';
import { verifyToken, requireRole, requireLocation } from '../middleware/auth.js';

const router = Router();
router.use(verifyToken, requireRole(['TILL_OPERATOR']), requireLocation);

router.post('/orders', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const { guestId, reservationId, items } = req.body as {
    guestId?:       number;
    reservationId?: number;
    items: { menuItemId: number; quantity: number }[];
  };

  if (!items || items.length === 0) {
    res.status(400).json({ error: 'items are required.' });
    return;
  }

  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: items.map(i => i.menuItemId) }, locationId },
  });

  const priceMap = Object.fromEntries(menuItems.map(m => [m.id, m.price]));
  const total    = items.reduce((sum, i) => sum + (priceMap[i.menuItemId] ?? 0) * i.quantity, 0);

  const order = await prisma.order.create({
    data: {
      locationId,
      guestId:       guestId       ?? null,
      reservationId: reservationId ?? null,
      total,
      items: {
        create: items.map(i => ({
          menuItemId: i.menuItemId,
          quantity:   i.quantity,
          unitPrice:  priceMap[i.menuItemId] ?? 0,
        })),
      },
    },
    include: { items: { include: { menuItem: true } } },
  });

  res.status(201).json(order);
});

router.get('/orders', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const orders = await prisma.order.findMany({
    where:   { locationId, status: 'DONE' },
    include: { items: { include: { menuItem: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders);
});

router.patch('/orders/:id/deliver', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const id = parseInt(String(req.params['id'] ?? '0'));
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.locationId !== locationId) {
    res.status(403).json({ error: 'Order not found in your location.' });
    return;
  }
  const updated = await prisma.order.update({ where: { id }, data: { status: 'DELIVERED' } });
  res.json(updated);
});

export default router;
