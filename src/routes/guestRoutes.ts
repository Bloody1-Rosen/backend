import { Router } from 'express';
import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(verifyToken, requireRole(['GUEST']));

router.get('/reservations', async (req: Request, res: Response) => {
  const guestId = req.user!.id;
  const reservations = await prisma.reservation.findMany({
    where:   { guestId },
    include: { table: { include: { location: { select: { name: true } } } } },
    orderBy: { date: 'desc' },
  });
  res.json(reservations);
});

router.post('/reservations', async (req: Request, res: Response) => {
  const guestId = req.user!.id;
  const { tableId, guestCount, date } = req.body as {
    tableId: number; guestCount: number; date: string;
  };

  if (!tableId || !guestCount || !date) {
    res.status(400).json({ error: 'tableId, guestCount and date are required.' });
    return;
  }

  try {
    const reservation = await prisma.$transaction(async (tx) => {
      const table = await tx.table.findUnique({ where: { id: tableId } });
      if (!table || !table.isAvailable) {
        throw new Error('Table is not available.');
      }

      await tx.table.update({ where: { id: tableId }, data: { isAvailable: false } });

      return tx.reservation.create({
        data: { guestId, tableId, guestCount, date: new Date(date) },
        include: { table: { include: { location: { select: { name: true } } } } },
      });
    });

    res.status(201).json(reservation);
  } catch (error: any) {
    res.status(400).json({ error: error.message ?? 'Unable to create reservation.' });
  }
});

router.delete('/reservations/:id', async (req: Request, res: Response) => {
  const guestId = req.user!.id;
  const id = parseInt(String(req.params['id'] ?? '0'));
  const reservation = await prisma.reservation.findUnique({ where: { id } });
  if (!reservation || reservation.guestId !== guestId) {
    res.status(403).json({ error: 'Reservation not found.' });
    return;
  }

  await prisma.$transaction([
    prisma.reservation.update({ where: { id }, data: { status: 'CANCELLED' } }),
    prisma.table.update({ where: { id: reservation.tableId }, data: { isAvailable: true } }),
  ]);

  res.json({ message: 'Reservation cancelled.' });
});

router.get('/orders', async (req: Request, res: Response) => {
  const guestId = req.user!.id;
  const orders = await prisma.order.findMany({
    where:   { guestId },
    include: {
      items:    { include: { menuItem: true } },
      location: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders);
});

router.post('/orders', async (req: Request, res: Response) => {
  const guestId = req.user!.id;
  const { reservationId, items } = req.body as {
    reservationId: number;
    items: { menuItemId: number; quantity: number }[];
  };

  if (!reservationId || !items || items.length === 0) {
    res.status(400).json({ error: 'reservationId and items are required.' });
    return;
  }

  const reservation = await prisma.reservation.findUnique({
    where:   { id: reservationId },
    include: { table: true },
  });

  if (!reservation || reservation.guestId !== guestId) {
    res.status(403).json({ error: 'Reservation not found.' });
    return;
  }

  const locationId = reservation.table.locationId;
  const menuItems  = await prisma.menuItem.findMany({
    where: { id: { in: items.map(i => i.menuItemId) }, locationId },
  });

  const priceMap = Object.fromEntries(menuItems.map(m => [m.id, m.price]));
  const total    = items.reduce((sum, i) => sum + (priceMap[i.menuItemId] ?? 0) * i.quantity, 0);

  const order = await prisma.order.create({
    data: {
      guestId, reservationId, locationId, total,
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

export default router;
