import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import User from '../models/User.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

/**
 * Create an appointment for the authenticated account.
 * Customer identity is taken from the account, never from request data.
 */
export const createAppointment = async (req, res, next) => {
  try {
    const { serviceId, serviceName, appointmentDate, appointmentTime } = req.body;
    if (!serviceId?.trim() || !serviceName?.trim() ||
        !DATE_REGEX.test(appointmentDate || '') ||
        !TIME_REGEX.test(appointmentTime || '')) {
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
    const appointments = await Appointment.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({
      status: 'success',
      count: appointments.length,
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
