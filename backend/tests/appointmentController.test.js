import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAppointment,
  getAppointmentById,
} from '../src/controllers/appointmentController.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

test('createAppointment returns 400 when required fields are missing', async () => {
  const req = { body: {} };
  const res = createMockRes();
  let nextCalled = false;

  await createAppointment(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.status, 'error');
  assert.match(res.body.message, /Customer name is required/i);
});

test('createAppointment returns 400 for invalid email format', async () => {
  const req = {
    body: {
      customerName: 'Jane Doe',
      email: 'not-an-email',
      phone: '+1 555 123 4567',
      serviceId: 'general-health-checkup',
      serviceName: 'General Health Check-up',
      appointmentDate: 'Dec 20, 2026',
      appointmentTime: '10:30 AM',
    },
  };
  const res = createMockRes();

  await createAppointment(req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.status, 'error');
  assert.match(res.body.message, /valid email/i);
});

test('createAppointment returns 400 for invalid phone format', async () => {
  const req = {
    body: {
      customerName: 'Jane Doe',
      email: 'jane@example.com',
      phone: '123',
      serviceId: 'general-health-checkup',
      serviceName: 'General Health Check-up',
      appointmentDate: 'Dec 20, 2026',
      appointmentTime: '10:30 AM',
    },
  };
  const res = createMockRes();

  await createAppointment(req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.status, 'error');
  assert.match(res.body.message, /valid phone/i);
});

test('getAppointmentById returns 400 for invalid MongoDB ObjectId', async () => {
  const req = { params: { id: 'invalid-id' } };
  const res = createMockRes();

  await getAppointmentById(req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.status, 'error');
  assert.equal(res.body.message, 'Invalid appointment ID format.');
});

test('errorHandler returns 500 with safe message', () => {
  const err = new Error('Database failure');
  const res = createMockRes();

  errorHandler(err, {}, res, () => {});

  assert.equal(res.statusCode, 500);
  assert.equal(res.body.status, 'error');
  assert.equal(res.body.message, 'Database failure');
});
