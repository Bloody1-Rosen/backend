import { Router } from 'express';
import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';

const router = Router();

router.get('/locations', async (_req: Request, res: Response) => {
  const locations = await prisma.location.findMany({ where: { isActive: true } });
  res.json(locations);
});

router.get('/locations/:id', async (req: Request, res: Response) => {
  const id = parseInt(String(req.params['id'] ?? '0'));
  const location = await prisma.location.findUnique({
    where:   { id },
    include: {
      tables:    { where: { isAvailable: true } },
      menuItems: { where: { isAvailable: true } },
    },
  });
  if (!location) {
    res.status(404).json({ error: 'Location not found.' });
    return;
  }
  res.json(location);
});

export default router;
