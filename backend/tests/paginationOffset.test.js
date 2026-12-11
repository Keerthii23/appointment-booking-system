import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';
import { getAppointments } from '../src/controllers/appointmentController.js';
import { listAllAppointments } from '../src/controllers/adminController.js';

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('customer appointment pagination rejects offsets outside the safe integer range', async () => {
  const originalFind = Appointment.find;
  let queried = false;
  Appointment.find = () => { queried = true; throw new Error('Should reject before querying'); };
  try {
    const res = response();
    await getAppointments({
      query: { page: '9007199254740991', limit: '100' },
      user: { id: '507f1f77bcf86cd799439011' },
    }, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(queried, false);
  } finally {
    Appointment.find = originalFind;
  }
});

test('admin appointment pagination rejects offsets outside the safe integer range', async () => {
  const originalFind = Appointment.find;
  let queried = false;
  Appointment.find = () => { queried = true; throw new Error('Should reject before querying'); };
  try {
    const res = response();
    await listAllAppointments({ query: { page: '9007199254740991', limit: '100' } }, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(queried, false);
  } finally {
    Appointment.find = originalFind;
  }
});
