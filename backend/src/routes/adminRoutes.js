import { Router } from 'express';
import {
  exportAdminAppointments,
  getAppointmentSummary,
  listAllAppointments,
  updateAppointmentStatus
} from '../controllers/adminController.js';
import { getAdminAppointmentHistory } from '../controllers/appointmentAuditController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/appointments/summary', getAppointmentSummary);
router.get('/appointments', listAllAppointments);
router.get('/appointments/export.csv', exportAdminAppointments);
router.get('/appointments/:id/history', getAdminAppointmentHistory);
router.patch('/appointments/:id/status', updateAppointmentStatus);

export default router;
