import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import { recordAppointmentAudit } from '../utils/recordAppointmentAudit.js';

const VALID_STATUSES = new Set(['Confirmed', 'Pending', 'Completed', 'Cancelled']);
const ALLOWED_PREVIOUS_STATUSES = {
  Pending: ['Pending'],
  Confirmed: ['Pending', 'Confirmed'],
  Completed: ['Confirmed', 'Completed'],
  Cancelled: ['Pending', 'Confirmed', 'Cancelled'],
};

/** Admin-only view of all appointments, with optional status filtering. */
export const listAllAppointments = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) {
      if (!VALID_STATUSES.has(req.query.status)) {
        return res.status(400).json({ status: 'error', message: 'Invalid appointment status filter.' });
      }
      filter.status = req.query.status;
    }
    const { fromDate, toDate } = req.query;
    const isValidDate = (value) => {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const parsed = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    };
    if (fromDate !== undefined && !isValidDate(fromDate)) {
      return res.status(400).json({ status: 'error', message: 'fromDate must be a valid YYYY-MM-DD date.' });
    }
    if (toDate !== undefined && !isValidDate(toDate)) {
      return res.status(400).json({ status: 'error', message: 'toDate must be a valid YYYY-MM-DD date.' });
    }
    if (fromDate && toDate && fromDate > toDate) {
      return res.status(400).json({ status: 'error', message: 'fromDate cannot be later than toDate.' });
    }
    if (fromDate || toDate) {
      filter.appointmentDate = {
        ...(fromDate && { $gte: fromDate }),
        ...(toDate && { $lte: toDate }),
      };
    }

    const rawPage = req.query.page ?? '1';
    const rawLimit = req.query.limit ?? '20';
    if (!/^[0-9]+$/.test(String(rawPage)) || !/^[0-9]+$/.test(String(rawLimit))) {
      return res.status(400).json({ status: 'error', message: 'Page and limit must be positive integers.' });
    }

    const page = Number(rawPage);
    const limit = Number(rawLimit);
    if (!Number.isSafeInteger(page) || page < 1 ||
        !Number.isSafeInteger(limit) || limit < 1 || limit > 100 ||
        !Number.isSafeInteger((page - 1) * limit) ||
        !Number.isSafeInteger(page * limit)) {
      return res.status(400).json({ status: 'error', message: 'Page must be positive and limit must be between 1 and 100.' });
    }

    const [appointments, total] = await Promise.all([
      Appointment.find(filter).sort({ appointmentDate: 1, appointmentTime: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
      Appointment.countDocuments(filter),
    ]);
    return res.status(200).json({
      status: 'success',
      count: appointments.length,
      pagination: {
        page, limit, total, totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
      data: appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/** Admin-only status management with explicit allowed transitions. */
export const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid appointment ID format.' });
    }
    if (!VALID_STATUSES.has(status)) {
      return res.status(400).json({ status: 'error', message: 'A valid appointment status is required.' });
    }

    const previousAppointment = await Appointment.findById(id).select('status').lean();
    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, status: { $in: ALLOWED_PREVIOUS_STATUSES[status] } },
      { $set: { status } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!appointment) {
      const exists = await Appointment.exists({ _id: id });
      if (!exists) {
        return res.status(404).json({ status: 'error', message: 'Appointment not found.' });
      }
      return res.status(409).json({
        status: 'error',
        message: 'This appointment cannot transition from its current status to the requested status.',
      });
    }
    await recordAppointmentAudit({
      appointment,
      actorId: req.user.id,
      actorRole: 'admin',
      action: 'STATUS_CHANGED',
      previousValues: { status: previousAppointment?.status ?? null },
      newValues: { status: appointment.status },
    });

    return res.status(200).json({ status: 'success', data: appointment });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ status: 'error', message: 'The appointment slot is already occupied by another active booking.' });
    }
    return next(error);
  }
};

/** Admin dashboard summary using one grouped database query. */
export const getAppointmentSummary = async (_req, res, next) => {
  try {
    const groupedStatuses = await Appointment.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const byStatus = {
      Pending: 0,
      Confirmed: 0,
      Completed: 0,
      Cancelled: 0,
    };
    for (const item of groupedStatuses) {
      if (Object.hasOwn(byStatus, item._id)) byStatus[item._id] = item.count;
    }
    const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
    return res.status(200).json({
      status: 'success',
      data: {
        total,
        active: byStatus.Pending + byStatus.Confirmed,
        byStatus,
      },
    });
  } catch (error) {
    return next(error);
  }
};
