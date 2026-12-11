import { Router } from 'express';
import {
  createAppointment,
  getAppointments,
  getAppointmentById,
} from '../controllers/appointmentController.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.use(requireAuth);
router.post('/', createAppointment);
router.get('/', getAppointments);
router.get('/:id', getAppointmentById);

export default router;
