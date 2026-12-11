import test from 'node:test';
import assert from 'node:assert/strict';
import { listAllAppointments, updateAppointmentStatus } from '../src/controllers/adminController.js';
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
