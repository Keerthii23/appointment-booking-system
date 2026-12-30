import mongoose from 'mongoose';

const appointmentAuditSchema = new mongoose.Schema({
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  actorRole: {
    type: String,
    enum: ['customer', 'admin'],
    required: true,
  },
  action: {
    type: String,
    enum: ['BOOKED', 'CANCELLED', 'RESCHEDULED', 'STATUS_CHANGED'],
    required: true,
  },
  previousValues: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  newValues: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
}, { timestamps: true });

appointmentAuditSchema.index(
  { appointmentId: 1, createdAt: -1 },
  { name: 'appointment_audit_timeline' }
);

appointmentAuditSchema.index(
  { userId: 1, createdAt: -1 },
  { name: 'customer_audit_timeline' }
);

export default mongoose.model('AppointmentAudit', appointmentAuditSchema);
