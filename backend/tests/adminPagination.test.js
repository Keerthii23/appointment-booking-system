import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';
import { listAllAppointments } from '../src/controllers/adminController.js';

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('admin appointment list rejects invalid pagination values', async () => {
  const res = response();
  await listAllAppointments({ query: { page: 'nope', limit: '10' } }, res, () => {});
  assert.equal(res.statusCode, 400);
});

test('admin appointment list returns paginated records and totals', async () => {
  const originalFind = Appointment.find;
  const originalCountDocuments = Appointment.countDocuments;
  let capturedSort;
  let skipValue;
  let limitValue;
  const appointments = [{ _id: 'a1' }];
  Appointment.find = () => ({
    sort(value) {
      capturedSort = value;
      return {
        skip(value) {
          skipValue = value;
          return { limit(value2) { limitValue = value2; return Promise.resolve(appointments); } };
        },
      };
    },
  });
  Appointment.countDocuments = async () => 31;

  try {
    const res = response();
    await listAllAppointments({ query: { page: '3', limit: '10' } }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedSort, { appointmentDate: 1, appointmentTime: 1, _id: 1 });
    assert.equal(skipValue, 20);
    assert.equal(limitValue, 10);
    assert.equal(res.body.pagination.total, 31);
    assert.equal(res.body.pagination.totalPages, 4);
    assert.equal(res.body.pagination.hasNextPage, true);
    assert.equal(res.body.pagination.hasPreviousPage, true);
    assert.deepEqual(res.body.data, appointments);
  } finally {
    Appointment.find = originalFind;
    Appointment.countDocuments = originalCountDocuments;
  }
});
