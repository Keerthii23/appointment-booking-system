import { Router } from 'express';
import {
  createAppointment,
  cancelAppointment,
  getAppointmentAvailability,
  getAppointments,
  getAppointmentById,
} from '../controllers/appointmentController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { getCustomerAppointmentHistory } from '../controllers/appointmentAuditController.js';
import { availabilityRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Availability is public and contains no customer or appointment-owner data.
router.get('/availability', availabilityRateLimiter, getAppointmentAvailability);

router.use(requireAuth);
router.post('/', createAppointment);
router.get('/', getAppointments);
router.patch('/:id/cancel', cancelAppointment);
router.get('/:id', getAppointmentById);
router.get('/:id/history', getCustomerAppointmentHistory);

export default router;
