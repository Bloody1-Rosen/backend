import { Router } from 'express';
import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';
import { verifyToken, requireRole, requireLocation } from '../middleware/auth.js';

const router = Router();
router.use(verifyToken, requireRole(['LOCATION_MANAGER']), requireLocation);

router.get('/overview', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const location = await prisma.location.findUnique({
    where:   { id: locationId },
    include: { _count: { select: { orders: true, accounts: true, tables: true } } },
  });
  res.json(location);
});

router.get('/orders', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const orders = await prisma.order.findMany({
    where:   { locationId },
    include: {
      items: { include: { menuItem: true } },
      guest: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders);
});

router.get('/crew', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const crew = await prisma.account.findMany({
    where:  { locationId, role: { in: ['COOK', 'TILL_OPERATOR', 'LOCATION_MANAGER'] } },
    select: { id: true, name: true, role: true, salary: true, isActive: true },
  });
  res.json(crew);
});

router.get('/reservations', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const reservations = await prisma.reservation.findMany({
    where:   { table: { locationId } },
    include: {
      guest: { select: { name: true } },
      table: { select: { tableNumber: true } },
    },
    orderBy: { date: 'asc' },
  });
  res.json(reservations);
});

router.get('/sales', async (req: Request, res: Response) => {
  const locationId = req.user!.locationId!;
  const result = await prisma.order.aggregate({
    where:  { locationId, status: { in: ['DONE', 'DELIVERED'] } },
    _sum:   { total: true },
    _count: { id: true },
  });
  res.json({ totalSales: result._sum.total ?? 0, orderCount: result._count.id });
});

export default router;
