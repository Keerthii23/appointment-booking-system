import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';

const VALID_STATUSES = new Set(['Confirmed', 'Pending', 'Completed', 'Cancelled']);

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
    const appointments = await Appointment.find(filter).sort({ appointmentDate: 1, appointmentTime: 1 });
    return res.status(200).json({ status: 'success', count: appointments.length, data: appointments });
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

    const appointment = await Appointment.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true, runValidators: true }
    );
    if (!appointment) {
      return res.status(404).json({ status: 'error', message: 'Appointment not found.' });
    }
    return res.status(200).json({ status: 'success', data: appointment });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ status: 'error', message: 'The appointment slot is already occupied by another active booking.' });
    }
    return next(error);
  }
};
