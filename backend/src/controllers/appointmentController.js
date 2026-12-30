import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import User from '../models/User.js';
import { SERVICE_CATALOG, isValidService } from '../data/serviceCatalog.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const BASE_TIME_SLOTS = ['09:00', '09:45', '10:30', '11:15', '13:00', '13:45', '14:30', '15:15', '16:00'];

/**
 * Create an appointment for the authenticated account.
 * Customer identity is taken from the account, never from request data.
 */
export const createAppointment = async (req, res, next) => {
  try {
    const { serviceId, serviceName, appointmentDate, appointmentTime } = req.body;
    if (!isValidService(serviceId, serviceName) ||
        typeof appointmentDate !== 'string' || !DATE_REGEX.test(appointmentDate) ||
        typeof appointmentTime !== 'string' || !TIME_REGEX.test(appointmentTime)) {
      return res.status(400).json({
        status: 'error',
        message: 'Service, a valid date (YYYY-MM-DD), and a valid time (HH:mm) are required.',
      });
    }

    const selectedDate = new Date(`${appointmentDate}T00:00:00.000Z`);
    if (Number.isNaN(selectedDate.getTime()) ||
        selectedDate.toISOString().slice(0, 10) !== appointmentDate ||
        selectedDate < new Date(new Date().toISOString().slice(0, 10))) {
      return res.status(400).json({ status: 'error', message: 'Appointment date must be a valid current or future date.' });
    }

    if (selectedDate.getUTCDay() === 0 || !BASE_TIME_SLOTS.includes(appointmentTime)) {
      return res.status(400).json({
        status: 'error',
        message: 'Please choose an available appointment time. Bookings are not available on Sundays.',
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ status: 'error', message: 'Account no longer exists. Please sign in again.' });

    const appointment = await Appointment.create({
      userId: user._id,
      customerName: user.fullName,
      email: user.email,
      phone: user.phone,
      serviceId: serviceId.trim(),
      serviceName: serviceName.trim(),
      appointmentDate,
      appointmentTime,
    });

    return res.status(201).json({ status: 'success', data: appointment });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ status: 'error', message: 'This appointment slot has just been booked. Please choose another available time.' });
    }
    return next(error);
  }
};

/** Return only appointments owned by the authenticated account. */
export const getAppointments = async (req, res, next) => {
  try {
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

    const filter = { userId: req.user.id };
    const allowedStatuses = new Set(['Confirmed', 'Pending', 'Completed', 'Cancelled']);
    if (req.query.status !== undefined) {
      if (typeof req.query.status !== 'string' || !allowedStatuses.has(req.query.status)) {
        return res.status(400).json({ status: 'error', message: 'Invalid appointment status filter.' });
      }
      filter.status = req.query.status;
    }
    const [appointments, total] = await Promise.all([
      Appointment.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Appointment.countDocuments(filter),
    ]);
    return res.status(200).json({
      status: 'success',
      count: appointments.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
      data: appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/** Return a single appointment only when it belongs to the authenticated account. */
export const getAppointmentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid appointment ID format.' });
    }

    const appointment = await Appointment.findOne({ _id: id, userId: req.user.id });
    if (!appointment) {
      return res.status(404).json({ status: 'error', message: 'Appointment not found.' });
    }

    return res.status(200).json({ status: 'success', data: appointment });
  } catch (error) {
    return next(error);
  }
};

/** Public availability lookup; it returns slot states, never customer information. */
export const getAppointmentAvailability = async (req, res, next) => {
  try {
    const { serviceId, date } = req.query;
    if (typeof serviceId !== 'string' || !Object.hasOwn(SERVICE_CATALOG, serviceId.trim()) ||
        typeof date !== 'string' || !DATE_REGEX.test(date)) {
      return res.status(400).json({ status: 'error', message: 'A service ID and date in YYYY-MM-DD format are required.' });
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
      return res.status(400).json({ status: 'error', message: 'Please provide a valid calendar date.' });
    }
    const today = new Date().toISOString().slice(0, 10);
    if (date < today) {
      return res.status(400).json({ status: 'error', message: 'Availability can only be checked for today or a future date.' });
    }

    if (parsedDate.getUTCDay() === 0) {
      return res.status(200).json({
        status: 'success',
        data: { serviceId: serviceId.trim(), date, slots: [] },
      });
    }

    const bookedAppointments = await Appointment.find({
      serviceId: serviceId.trim(),
      appointmentDate: date,
      status: { $in: ['Pending', 'Confirmed'] },
    }).select('appointmentTime -_id').lean();
    const bookedTimes = new Set(bookedAppointments.map((appointment) => appointment.appointmentTime));
    const slots = BASE_TIME_SLOTS.map((time) => ({
      time,
      available: !bookedTimes.has(time),
    }));

    return res.status(200).json({ status: 'success', data: { serviceId: serviceId.trim(), date, slots } });
  } catch (error) {
    return next(error);
  }
};

/** Cancel a customer's own appointment while it is still active. */
export const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid appointment ID format.' });
    }

    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, userId: req.user.id, status: { $in: ['Confirmed', 'Pending'] } },
      { $set: { status: 'Cancelled' } },
      { returnDocument: 'after', runValidators: true }
    );

    if (!appointment) {
      const existingAppointment = await Appointment.findOne({ _id: id, userId: req.user.id }).select('status').lean();
      if (!existingAppointment) {
        return res.status(404).json({ status: 'error', message: 'Appointment not found for this account.' });
      }
      return res.status(409).json({
        status: 'error',
        message: `An appointment with status "${existingAppointment.status}" cannot be cancelled.`,
      });
    }

    return res.status(200).json({ status: 'success', data: appointment });
  } catch (error) {
    return next(error);
  }
};


/**
 * Reschedule an active appointment owned by the authenticated customer.
 * The database unique index protects the destination slot against race conditions.
 */
export const rescheduleAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { appointmentDate, appointmentTime } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid appointment ID format.',
      });
    }

    if (
      typeof appointmentDate !== 'string' ||
      !DATE_REGEX.test(appointmentDate) ||
      typeof appointmentTime !== 'string' ||
      !TIME_REGEX.test(appointmentTime)
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'A valid appointment date (YYYY-MM-DD) and time (HH:mm) are required.',
      });
    }

    const selectedDate = new Date(`${appointmentDate}T00:00:00.000Z`);
    const today = new Date().toISOString().slice(0, 10);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate.toISOString().slice(0, 10) !== appointmentDate ||
      appointmentDate < today
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Appointment date must be a valid current or future date.',
      });
    }

    if (
      selectedDate.getUTCDay() === 0 ||
      !BASE_TIME_SLOTS.includes(appointmentTime)
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Please choose a valid appointment time. Bookings are not available on Sundays.',
      });
    }

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: id,
        userId: req.user.id,
        status: { $in: ['Confirmed', 'Pending'] },
      },
      {
        $set: { appointmentDate, appointmentTime },
      },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!appointment) {
      const existingAppointment = await Appointment.findOne({
        _id: id,
        userId: req.user.id,
      }).select('status').lean();

      if (!existingAppointment) {
        return res.status(404).json({
          status: 'error',
          message: 'Appointment not found for this account.',
        });
      }

      return res.status(409).json({
        status: 'error',
        message: `An appointment with status "${existingAppointment.status}" cannot be rescheduled.`,
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Appointment rescheduled successfully.',
      data: appointment,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        status: 'error',
        message: 'The selected appointment slot is already booked. Please choose another time.',
      });
    }

    return next(error);
  }
};
