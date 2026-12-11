import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';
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
  Appointment.findOneAndUpdate = async (filter, update, options) => {
    assert.deepEqual(filter.status, { $in: ['Confirmed', 'Completed'] });
    assert.deepEqual(update, { $set: { status: 'Completed' } });
    assert.equal(options.returnDocument, 'after');
    return { _id: filter._id, status: 'Completed' };
  };

  try {
    const res = response();
    await updateAppointmentStatus({
      params: { id: '507f1f77bcf86cd799439011' },
      body: { status: 'Completed' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.status, 'Completed');
  } finally {
    Appointment.findOneAndUpdate = originalFindOneAndUpdate;
  }
});
