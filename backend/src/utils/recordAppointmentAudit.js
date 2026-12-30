import AppointmentAudit from '../models/AppointmentAudit.js';

/**
 * Audit logging must not turn a successful booking/status change into an API
 * failure. Errors are logged for operational monitoring and can be retried
 * through a future durable event/outbox workflow.
 */
export const recordAppointmentAudit = async ({
  appointment,
  actorId,
  actorRole,
  action,
  previousValues = null,
  newValues = null,
}) => {
  try {
    await AppointmentAudit.create({
      appointmentId: appointment._id,
      userId: appointment.userId,
      actorId,
      actorRole,
      action,
      previousValues,
      newValues,
    });
  } catch (error) {
    console.error('Appointment audit event could not be saved:', error.message);
  }
};
