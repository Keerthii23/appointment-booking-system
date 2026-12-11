import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';
import { getAppointments } from '../src/controllers/appointmentController.js';

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('customer appointment history rejects unknown status filters', async () => {
  const res = response();
  await getAppointments({
    query: { status: 'Archived' },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /Invalid appointment status/);
});

test('customer appointment history combines status filtering with account ownership', async () => {
  const originalFind = Appointment.find;
  const originalCountDocuments = Appointment.countDocuments;
  let capturedFilter;
  Appointment.find = (filter) => {
    capturedFilter = filter;
    return { sort() { return { skip() { return { limit() { return { lean: async () => [] }; } }; } }; } };
  };
  Appointment.countDocuments = async (filter) => {
    assert.deepEqual(filter, capturedFilter);
    return 0;
  };
  try {
    const res = response();
    await getAppointments({
      query: { status: 'Completed' },
      user: { id: '507f1f77bcf86cd799439011' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedFilter, {
      userId: '507f1f77bcf86cd799439011',
      status: 'Completed',
    });
  } finally {
    Appointment.find = originalFind;
    Appointment.countDocuments = originalCountDocuments;
  }
});
