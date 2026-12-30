import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import AppointmentAudit from '../models/AppointmentAudit.js';

const getAppointmentId = (id) => mongoose.Types.ObjectId.isValid(id);

/** Customers can only view the audit timeline for their own appointment. */
export const getCustomerAppointmentHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!getAppointmentId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid appointment ID format.' });
    }

    const appointment = await Appointment.findOne({
      _id: id,
      userId: req.user.id,
    }).select('_id').lean();

    if (!appointment) {
      return res.status(404).json({ status: 'error', message: 'Appointment not found.' });
    }

    const events = await AppointmentAudit.find({ appointmentId: appointment._id })
      .sort({ createdAt: -1, _id: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      status: 'success',
      count: events.length,
      data: events,
    });
  } catch (error) {
    return next(error);
  }
};

/** Admin-only audit timeline for any appointment. */
export const getAdminAppointmentHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!getAppointmentId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid appointment ID format.' });
    }

    const exists = await Appointment.exists({ _id: id });
    if (!exists) {
      return res.status(404).json({ status: 'error', message: 'Appointment not found.' });
    }

    const events = await AppointmentAudit.find({ appointmentId: id })
      .sort({ createdAt: -1, _id: -1 })
      .limit(200)
      .lean();

    return res.status(200).json({
      status: 'success',
      count: events.length,
      data: events,
    });
  } catch (error) {
    return next(error);
  }
};
