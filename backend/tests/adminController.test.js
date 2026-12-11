import test from 'node:test';
import assert from 'node:assert/strict';
import { getAppointmentSummary, listAllAppointments, updateAppointmentStatus } from '../src/controllers/adminController.js';
import Appointment from '../src/models/Appointment.js';
import { requireAdmin } from '../src/middleware/requireAdmin.js';
import User from '../src/models/User.js';

const mockResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('admin appointment list rejects an unsupported status filter', async () => {
  const res = mockResponse();
  await listAllAppointments({ query: { status: 'Unknown' } }, res, () => {});
  assert.equal(res.statusCode, 400);
});

test('admin status update rejects invalid appointment IDs', async () => {
  const res = mockResponse();
  await updateAppointmentStatus({ params: { id: 'not-an-object-id' }, body: { status: 'Completed' } }, res, () => {});
  assert.equal(res.statusCode, 400);
});

test('admin status update rejects unsupported statuses', async () => {
  const res = mockResponse();
  await updateAppointmentStatus({ params: { id: '507f1f77bcf86cd799439011' }, body: { status: 'Approved' } }, res, () => {});
  assert.equal(res.statusCode, 400);
});

test('requireAdmin denies customers', async () => {
  const originalFindById = User.findById;
  User.findById = () => ({ select: async () => ({ role: 'customer' }) });
  try {
    const res = mockResponse();
    let nextCalled = false;
    await requireAdmin({ user: { id: '507f1f77bcf86cd799439011' } }, res, () => { nextCalled = true; });
    assert.equal(res.statusCode, 403);
    assert.equal(nextCalled, false);
  } finally {
    User.findById = originalFindById;
  }
});

test('requireAdmin permits an account with the administrator role', async () => {
  const originalFindById = User.findById;
  User.findById = () => ({ select: async () => ({ role: 'admin' }) });
  try {
    const res = mockResponse();
    let nextCalled = false;
    await requireAdmin({ user: { id: '507f1f77bcf86cd799439011' } }, res, () => { nextCalled = true; });
    assert.equal(res.statusCode, 200);
    assert.equal(nextCalled, true);
  } finally {
    User.findById = originalFindById;
  }
});


test('admin appointment summary aggregates counts and fills missing statuses with zero', async () => {
  const originalAggregate = Appointment.aggregate;
  let pipeline;
  Appointment.aggregate = async (value) => {
    pipeline = value;
    return [{ _id: 'Pending', count: 3 }, { _id: 'Completed', count: 2 }];
  };
  try {
    const res = mockResponse();
    await getAppointmentSummary({}, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(pipeline, [{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    assert.deepEqual(res.body.data, {
      total: 5,
      active: 3,
      byStatus: { Pending: 3, Confirmed: 0, Completed: 2, Cancelled: 0 },
    });
  } finally {
    Appointment.aggregate = originalAggregate;
  }
});

test('admin appointment summary forwards database errors to error middleware', async () => {
  const originalAggregate = Appointment.aggregate;
  const failure = new Error('summary aggregation failed');
  Appointment.aggregate = async () => { throw failure; };
  try {
    let forwarded;
    await getAppointmentSummary({}, mockResponse(), (error) => { forwarded = error; });
    assert.equal(forwarded, failure);
  } finally {
    Appointment.aggregate = originalAggregate;
  }
});
