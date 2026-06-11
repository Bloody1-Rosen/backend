import { Router } from 'express';
import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(verifyToken, requireRole(['OPERATIONS_MANAGER', 'ADMIN']));

router.get('/overview', async (_req: Request, res: Response) => {
  const locations = await prisma.location.findMany({
    include: { _count: { select: { orders: true, accounts: true } } },
  });
  res.json(locations);
});

router.get('/orders', async (_req: Request, res: Response) => {
  const orders = await prisma.order.findMany({
    include: {
      location: { select: { name: true } },
      items:    { include: { menuItem: true } },
      guest:    { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders);
});

router.get('/crew', async (_req: Request, res: Response) => {
  const crew = await prisma.account.findMany({
    where: { role: { in: ['LOCATION_MANAGER', 'COOK', 'TILL_OPERATOR', 'OPERATIONS_MANAGER'] } },
    select: {
      id: true, name: true, role: true, salary: true, isActive: true,
      location: { select: { name: true } },
    },
  });
  res.json(crew);
});

router.get('/sales', async (_req: Request, res: Response) => {
  const sales = await prisma.order.groupBy({
    by: ['locationId'],
    _sum:   { total: true },
    _count: { id: true },
    where:  { status: { in: ['DONE', 'DELIVERED'] } },
  });
  const locations = await prisma.location.findMany({ select: { id: true, name: true } });
  const locationMap = Object.fromEntries(locations.map(l => [l.id, l.name]));
  const result = sales.map(s => ({
    locationId:   s.locationId,
    locationName: locationMap[s.locationId] ?? 'Unknown',
    totalSales:   s._sum.total ?? 0,
    orderCount:   s._count.id,
  }));
  res.json(result);
});

export default router;
