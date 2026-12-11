import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAppointment,
  getAppointmentById,
} from '../src/controllers/appointmentController.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const createMockRes = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(payload) { this.body = payload; return this; },
});

test('createAppointment rejects missing service and schedule fields', async () => {
  const res = createMockRes();
  await createAppointment({ body: {}, user: { id: '507f1f77bcf86cd799439011' } }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /Service/);
});

test('createAppointment rejects a non-ISO appointment date', async () => {
  const res = createMockRes();
  await createAppointment({
    body: {
      serviceId: 'consultation',
      serviceName: 'Consultation',
      appointmentDate: 'Dec 20, 2026',
      appointmentTime: '10:30 AM',
    },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /YYYY-MM-DD/);
});

test('createAppointment rejects an invalid 24-hour time', async () => {
  const res = createMockRes();
  await createAppointment({
    body: {
      serviceId: 'consultation',
      serviceName: 'Consultation',
      appointmentDate: '2026-12-20',
      appointmentTime: '25:90',
    },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /HH:mm/);
});

test('getAppointmentById rejects an invalid MongoDB ObjectId', async () => {
  const res = createMockRes();
  await getAppointmentById({ params: { id: 'invalid-id' }, user: { id: '507f1f77bcf86cd799439011' } }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, 'Invalid appointment ID format.');
});

test('errorHandler returns a safe error response', () => {
  const res = createMockRes();
  errorHandler(new Error('Database failure'), {}, res, () => {});
  assert.equal(res.statusCode, 500);
  assert.equal(res.body.status, 'error');
  assert.equal(res.body.message, 'Database failure');
});
