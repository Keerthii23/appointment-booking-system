import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import { notifyAppointmentStatusUpdated } from '../services/appointmentEmailService.js';

const VALID_STATUSES = new Set([
  'Pending',
  'Confirmed',
  'Completed',
  'Cancelled'
]);

const ALLOWED_PREVIOUS_STATUSES = {
  Confirmed: ['Pending', 'Confirmed'],
  Completed: ['Confirmed', 'Completed'],
  Cancelled: ['Pending', 'Confirmed', 'Cancelled']
};

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
};

export const listAllAppointments = async (req, res, next) => {
  try {
    const {
      status,
      fromDate,
      toDate,
      serviceId,
      search,
      page = '1',
      limit = '20'
    } = req.query;

    if (status && !VALID_STATUSES.has(status)) {
      return res.status(400).json({ message: 'Invalid appointment status' });
    }

    if (fromDate && !isValidDate(fromDate)) {
      return res.status(400).json({ message: 'Invalid fromDate' });
    }

    if (toDate && !isValidDate(toDate)) {
      return res.status(400).json({ message: 'Invalid toDate' });
    }

    if (fromDate && toDate && fromDate > toDate) {
      return res.status(400).json({
        message: 'fromDate cannot be later than toDate'
      });
    }

    const pageNumber = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isSafeInteger(pageNumber) ||
      !Number.isSafeInteger(pageSize) ||
      pageNumber < 1 ||
      pageSize < 1 ||
      pageSize > 100 ||
      !Number.isSafeInteger((pageNumber - 1) * pageSize)
    ) {
      return res.status(400).json({ message: 'Invalid pagination values' });
    }

    const filter = {};

    if (status) filter.status = status;
    if (serviceId) filter.serviceId = serviceId;

    if (fromDate || toDate) {
      filter.appointmentDate = {};
      if (fromDate) filter.appointmentDate.$gte = fromDate;
      if (toDate) filter.appointmentDate.$lte = toDate;
    }

    if (typeof search === 'string' && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const expression = new RegExp(escaped, 'i');
      filter.$or = [
        { customerName: expression },
        { email: expression }
      ];
    }

    const skip = (pageNumber - 1) * pageSize;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .sort({ appointmentDate: 1, appointmentTime: 1, _id: 1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      Appointment.countDocuments(filter)
    ]);

    return res.status(200).json({
      data: appointments,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
        hasNextPage: skip + appointments.length < total,
        hasPreviousPage: pageNumber > 1
      }
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid appointment ID' });
    }

    if (!VALID_STATUSES.has(status)) {
      return res.status(400).json({ message: 'Invalid appointment status' });
    }

    const allowedPrevious = ALLOWED_PREVIOUS_STATUSES[status];

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: id,
        status: { $in: allowedPrevious }
      },
      { $set: { status } },
      { returnDocument: 'after' }
    );

    if (!appointment) {
      const exists = await Appointment.exists({ _id: id });

      if (!exists) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      return res.status(409).json({
        message: 'Appointment cannot transition from its current status'
      });
    }

    return res.status(200).json({
      message: 'Appointment status updated successfully',
      data: appointment
    });
  } catch (error) {
    return next(error);
  }
};

export const getAppointmentSummary = async (_req, res, next) => {
  try {
    const results = await Appointment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const byStatus = {
      Pending: 0,
      Confirmed: 0,
      Completed: 0,
      Cancelled: 0
    };

    for (const item of results) {
      if (Object.hasOwn(byStatus, item._id)) {
        byStatus[item._id] = item.count;
      }
    }

    const total = Object.values(byStatus).reduce(
      (sum, count) => sum + count,
      0
    );

    return res.status(200).json({
      data: {
        total,
        active: byStatus.Pending + byStatus.Confirmed,
        byStatus
      }
    });
  } catch (error) {
    return next(error);
  }
};

const csvColumns = [
  ['Appointment ID', '_id'],
  ['Customer Name', 'customerName'],
  ['Email', 'email'],
  ['Phone', 'phone'],
  ['Service', 'serviceName'],
  ['Service ID', 'serviceId'],
  ['Appointment Date', 'appointmentDate'],
  ['Appointment Time', 'appointmentTime'],
  ['Status', 'status'],
  ['Created At', 'createdAt'],
];

export const escapeCsvCell = (value) => {
  let text = value == null ? '' : String(value);

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
};

export const appointmentsToCsv = (appointments) => {
  const header = csvColumns
    .map(([label]) => escapeCsvCell(label))
    .join(',');

  const rows = appointments.map((appointment) =>
    csvColumns
      .map(([, field]) => escapeCsvCell(appointment[field]))
      .join(',')
  );

  return [header, ...rows].join('\r\n') + '\r\n';
};

export const exportAdminAppointments = async (req, res, next) => {
  try {
    const { status, fromDate, toDate, serviceId, search } = req.query;

    if (status && !VALID_STATUSES.has(status)) {
      return res.status(400).json({ message: 'Invalid appointment status' });
    }

    if (fromDate && !isValidDate(fromDate)) {
      return res.status(400).json({ message: 'Invalid fromDate' });
    }

    if (toDate && !isValidDate(toDate)) {
      return res.status(400).json({ message: 'Invalid toDate' });
    }

    if (fromDate && toDate && fromDate > toDate) {
      return res.status(400).json({
        message: 'fromDate cannot be later than toDate'
      });
    }

    const filter = {};

    if (status) filter.status = status;
    if (serviceId) filter.serviceId = serviceId;

    if (fromDate || toDate) {
      filter.appointmentDate = {};
      if (fromDate) filter.appointmentDate.$gte = fromDate;
      if (toDate) filter.appointmentDate.$lte = toDate;
    }

    if (typeof search === 'string' && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const expression = new RegExp(escaped, 'i');

      filter.$or = [
        { customerName: expression },
        { email: expression }
      ];
    }

    const appointments = await Appointment.find(filter)
      .sort({ appointmentDate: 1, appointmentTime: 1, _id: 1 })
      .limit(10000)
      .lean();

    const csv = appointmentsToCsv(appointments);

    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="appointments.csv"',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });

    return res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    return next(error);
  }
};


