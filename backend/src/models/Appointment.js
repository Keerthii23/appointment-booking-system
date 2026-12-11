import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: 20,
    },
    serviceId: {
      type: String,
      required: [true, 'Service ID is required'],
      trim: true,
      maxlength: 100,
    },
    serviceName: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: 120,
    },
    appointmentDate: {
      type: String,
      required: [true, 'Appointment date is required'],
      trim: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Appointment date must use YYYY-MM-DD format'],
    },
    appointmentTime: {
      type: String,
      required: [true, 'Appointment time is required'],
      trim: true,
      match: [/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Appointment time must use HH:mm format'],
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Pending', 'Completed', 'Cancelled'],
      default: 'Confirmed',
    },
  },
  { timestamps: true }
);

// Supports admin listings filtered by status while preserving chronological pagination.
appointmentSchema.index(
  { status: 1, appointmentDate: 1, appointmentTime: 1, _id: 1 },
  { name: 'admin_status_appointment_schedule' }
);

// Supports the customer history query and its newest-first sort without a blocking in-memory sort.
appointmentSchema.index({ userId: 1, createdAt: -1, _id: -1 }, { name: 'customer_appointment_history' });

// Supports user-scoped history when customers filter by appointment status.
appointmentSchema.index(
  { userId: 1, status: 1, createdAt: -1, _id: -1 },
  { name: 'customer_status_appointment_history' }
);

// Supports availability lookups by service, date, and active booking status.
appointmentSchema.index(
  { serviceId: 1, appointmentDate: 1, status: 1, appointmentTime: 1 },
  { name: 'appointment_availability_lookup' }
);

// Supports the admin schedule's date/time ordering and stable paginated reads.
appointmentSchema.index(
  { appointmentDate: 1, appointmentTime: 1, _id: 1 },
  { name: 'admin_appointment_schedule' }
);

// The database enforces one active booking per service, date, and time slot.
// This unique index also prevents race-condition double bookings.
appointmentSchema.index(
  { serviceId: 1, appointmentDate: 1, appointmentTime: 1 },
  { unique: true, name: 'unique_service_appointment_slot', partialFilterExpression: { status: { $in: ['Confirmed', 'Pending'] } } }
);

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
