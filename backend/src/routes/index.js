import { Router } from 'express';
import appointmentRoutes from './appointmentRoutes.js';
import authRoutes from './authRoutes.js';
import healthRoutes from './healthRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/appointments', appointmentRoutes);

export default router;
