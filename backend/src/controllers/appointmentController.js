import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,15}$/;

/**
 * Create a new appointment.
 * POST /api/appointments
 */
export const createAppointment = async (req, res, next) => {
  try {
    const {
      customerName,
      email,
      phone,
      serviceId,
      serviceName,
      appointmentDate,
      appointmentTime,
    } = req.body;

    const errors = [];

    if (!customerName || !String(customerName).trim()) {
      errors.push('Customer name is required.');
    }
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      errors.push('A valid email address is required.');
    }
    if (!phone || !PHONE_REGEX.test(String(phone).trim())) {
      errors.push('A valid phone number is required.');
    }
    if (!serviceId || !String(serviceId).trim()) {
      errors.push('Service ID is required.');
    }
    if (!serviceName || !String(serviceName).trim()) {
      errors.push('Service name is required.');
    }
    if (!appointmentDate || !String(appointmentDate).trim()) {
      errors.push('Appointment date is required.');
    }
    if (!appointmentTime || !String(appointmentTime).trim()) {
      errors.push('Appointment time is required.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: errors.join(' '),
      });
    }

    const appointment = await Appointment.create({
      customerName: String(customerName).trim(),
      email: String(email).trim(),
      phone: String(phone).trim(),
      serviceId: String(serviceId).trim(),
      serviceName: String(serviceName).trim(),
      appointmentDate: String(appointmentDate).trim(),
      appointmentTime: String(appointmentTime).trim(),
    });

    return res.status(201).json({
      status: 'success',
      data: appointment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Retrieve all appointments.
 * GET /api/appointments
 */
export const getAppointments = async (_req, res, next) => {
  try {
    const appointments = await Appointment.find().sort({ createdAt: -1 });
    return res.status(200).json({
      status: 'success',
      count: appointments.length,
      data: appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Retrieve a single appointment by ID.
 * GET /api/appointments/:id
 */
export const getAppointmentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid appointment ID format.',
      });
    }

    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({
        status: 'error',
        message: 'Appointment not found.',
      });
    }

    return res.status(200).json({
      status: 'success',
      data: appointment,
    });
  } catch (error) {
    return next(error);
  }
};
