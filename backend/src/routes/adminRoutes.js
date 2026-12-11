import { Router } from 'express';
import { listAllAppointments, updateAppointmentStatus } from '../controllers/adminController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();
router.use(requireAuth, requireAdmin);
router.get('/appointments', listAllAppointments);
router.patch('/appointments/:id/status', updateAppointmentStatus);

export default router;
