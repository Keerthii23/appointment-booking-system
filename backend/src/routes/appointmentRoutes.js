import { Router } from 'express';
import {
  createAppointment,
  getAppointments,
  getAppointmentById,
} from '../controllers/appointmentController.js';

const router = Router();

router.post('/', createAppointment);
router.get('/', getAppointments);
router.get('/:id', getAppointmentById);

export default router;
