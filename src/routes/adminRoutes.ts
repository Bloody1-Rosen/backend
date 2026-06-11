import { Router } from 'express';
import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(verifyToken, requireRole(['ADMIN']));

router.post('/locations', async (req: Request, res: Response) => {
  const { name, address, phone } = req.body as {
    name: string; address: string; phone?: string;
  };
  if (!name || !address) {
    res.status(400).json({ error: 'name and address are required.' });
    return;
  }
  try {
    const location = await prisma.location.create({ data: { name, address, phone } });
    res.status(201).json(location);
  } catch {
    res.status(409).json({ error: 'Location name already exists.' });
  }
});

router.get('/locations', async (_req: Request, res: Response) => {
  const locations = await prisma.location.findMany({ orderBy: { id: 'asc' } });
  res.json(locations);
});

router.post('/accounts', async (req: Request, res: Response) => {
  const { name, email, password, role, locationId, salary } = req.body as {
    name: string; email: string; password: string;
    role: string; locationId?: number; salary?: number;
  };
  if (!name || !email || !password || !role) {
    res.status(400).json({ error: 'name, email, password and role are required.' });
    return;
  }
  const hashed = await bcrypt.hash(password, 10);
  try {
    const account = await prisma.account.create({
      data: {
        name, email, password: hashed,
        role: role as any,
        locationId: locationId ?? null,
        salary:     salary     ?? null,
      },
    });
    res.status(201).json({ message: 'Account created.', accountId: account.id });
  } catch {
    res.status(409).json({ error: 'Email already in use.' });
  }
});

router.get('/accounts', async (_req: Request, res: Response) => {
  const accounts = await prisma.account.findMany({
    select: {
      id: true, name: true, email: true,
      role: true, isActive: true, locationId: true, salary: true,
      location: { select: { name: true } },
    },
    orderBy: { id: 'asc' },
  });
  res.json(accounts);
});

router.patch('/accounts/:id/role', async (req: Request, res: Response) => {
  const id = parseInt(String(req.params['id'] ?? '0'));
  const { role, locationId } = req.body as { role: string; locationId?: number };
  const account = await prisma.account.update({
    where: { id },
    data:  { role: role as any, locationId: locationId ?? null },
  });
  res.json({ message: 'Role updated.', account });
});

router.patch('/accounts/:id/disable', async (req: Request, res: Response) => {
  const id = parseInt(String(req.params['id'] ?? '0'));
  await prisma.account.update({ where: { id }, data: { isActive: false } });
  res.json({ message: 'Account disabled.' });
});

router.patch('/accounts/:id/enable', async (req: Request, res: Response) => {
  const id = parseInt(String(req.params['id'] ?? '0'));
  await prisma.account.update({ where: { id }, data: { isActive: true } });
  res.json({ message: 'Account enabled.' });
});

router.delete('/accounts/:id', async (req: Request, res: Response) => {
  const id = parseInt(String(req.params['id'] ?? '0'));
  await prisma.account.delete({ where: { id } });
  res.json({ message: 'Account deleted.' });
});

export default router;
