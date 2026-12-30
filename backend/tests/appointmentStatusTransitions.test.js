import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';
import AppointmentAudit from '../src/models/AppointmentAudit.js';
import { updateAppointmentStatus } from '../src/controllers/adminController.js';

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('admin status update returns 409 when a completed appointment is cancelled', async () => {
  const originalFindOneAndUpdate = Appointment.findOneAndUpdate;
  const originalExists = Appointment.exists;
  let filter;
  Appointment.findOneAndUpdate = async (query) => { filter = query; return null; };
  Appointment.exists = async () => ({ _id: '507f1f77bcf86cd799439011' });

  try {
    const res = response();
    await updateAppointmentStatus({
      params: { id: '507f1f77bcf86cd799439011' },
      body: { status: 'Cancelled' },
    }, res, () => {});
    assert.equal(res.statusCode, 409);
    assert.deepEqual(filter.status, { $in: ['Pending', 'Confirmed', 'Cancelled'] });
    assert.match(res.body.message, /cannot transition/);
  } finally {
    Appointment.findOneAndUpdate = originalFindOneAndUpdate;
    Appointment.exists = originalExists;
  }
});

test('admin status update permits a confirmed appointment to complete', async () => {
  const originalFindOneAndUpdate = Appointment.findOneAndUpdate;
  const originalAuditCreate = AppointmentAudit.create;
  AppointmentAudit.create = async () => {};
  Appointment.findOneAndUpdate = async (filter, update, options) => {
    assert.deepEqual(filter.status, { $in: ['Confirmed', 'Completed'] });
    assert.deepEqual(update, { $set: { status: 'Completed' } });
    assert.equal(options.returnDocument, 'before');
    return { _id: filter._id, userId: '507f1f77bcf86cd799439012', status: 'Confirmed' };
  };

  try {
    const res = response();
    await updateAppointmentStatus({
      params: { id: '507f1f77bcf86cd799439011' },
      body: { status: 'Completed' },
      user: { id: '507f1f77bcf86cd799439099' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.status, 'Completed');
  } finally {
    Appointment.findOneAndUpdate = originalFindOneAndUpdate;
    AppointmentAudit.create = originalAuditCreate;
  }
});

test('admin status changes record the actual previous and new status', async () => {
  const originalFindOneAndUpdate = Appointment.findOneAndUpdate;
  const originalAuditCreate = AppointmentAudit.create;
  const appointmentId = '507f1f77bcf86cd799439011';
  const adminId = '507f1f77bcf86cd799439099';
  let auditEvent;
  Appointment.findOneAndUpdate = async (_filter, _update, options) => {
    assert.equal(options.returnDocument, 'before');
    return { _id: appointmentId, userId: '507f1f77bcf86cd799439012', status: 'Confirmed' };
  };
  AppointmentAudit.create = async (event) => { auditEvent = event; };

  try {
    const res = response();
    await updateAppointmentStatus({
      params: { id: appointmentId },
      body: { status: 'Completed' },
      user: { id: adminId },
    }, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.status, 'Completed');
    assert.equal(auditEvent.action, 'STATUS_CHANGED');
    assert.equal(auditEvent.actorId, adminId);
    assert.equal(auditEvent.actorRole, 'admin');
    assert.deepEqual(auditEvent.previousValues, { status: 'Confirmed' });
    assert.deepEqual(auditEvent.newValues, { status: 'Completed' });
  } finally {
    Appointment.findOneAndUpdate = originalFindOneAndUpdate;
    AppointmentAudit.create = originalAuditCreate;
  }
});
