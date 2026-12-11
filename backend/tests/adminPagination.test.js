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

test('admin appointment list rejects page and limit products beyond safe integer precision', async () => {
  const res = response();
  await listAllAppointments({
    query: { page: '9007199254740991', limit: '2' },
  }, res, () => {});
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
          return { limit(value2) { limitValue = value2; return { lean: () => Promise.resolve(appointments) }; } };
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

test('admin appointment list rejects invalid and reversed date ranges', async () => {
  const invalid = response();
  await listAllAppointments({ query: { fromDate: '2026-02-30' } }, invalid, () => {});
  assert.equal(invalid.statusCode, 400);

  const reversed = response();
  await listAllAppointments({
    query: { fromDate: '2026-12-20', toDate: '2026-12-19' },
  }, reversed, () => {});
  assert.equal(reversed.statusCode, 400);
  assert.match(reversed.body.message, /cannot be later/);
});

test('admin appointment list applies inclusive date range filters', async () => {
  const originalFind = Appointment.find;
  const originalCountDocuments = Appointment.countDocuments;
  let capturedFilter;
  Appointment.find = (filter) => {
    capturedFilter = filter;
    return {
      sort() {
        return { skip() { return { limit() { return { lean: async () => [] }; } }; } };
      },
    };
  };
  Appointment.countDocuments = async (filter) => {
    assert.deepEqual(filter, capturedFilter);
    return 0;
  };
  try {
    const res = response();
    await listAllAppointments({
      query: { fromDate: '2026-12-01', toDate: '2026-12-31', status: 'Confirmed' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedFilter, {
      status: 'Confirmed',
      appointmentDate: { $gte: '2026-12-01', $lte: '2026-12-31' },
    });
  } finally {
    Appointment.find = originalFind;
    Appointment.countDocuments = originalCountDocuments;
  }
});
