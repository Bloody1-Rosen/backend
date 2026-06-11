import { Router } from 'express';
import authRoutes from './authRoutes.js';
import adminRoutes from './adminRoutes.js';
import operationsRoutes from './operationsRoutes.js';
import locationManagerRoutes from './locationManagerRoutes.js';
import cookRoutes from './cookRoutes.js';
import tillRoutes from './tillRoutes.js';
import guestRoutes from './guestRoutes.js';
import menuRoutes from './menuRoutes.js';
import publicRoutes from './publicRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/operations', operationsRoutes);
router.use('/location-manager', locationManagerRoutes);
router.use('/cook', cookRoutes);
router.use('/till', tillRoutes);
router.use('/guest', guestRoutes);
router.use('/menu', menuRoutes);
router.use('/public', publicRoutes);

export default router;
