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


test('admin appointment date range combines with status and applies the same filter to pagination totals', async () => {
  const originalFind = Appointment.find;
  const originalCountDocuments = Appointment.countDocuments;
  let capturedFilter;
  let capturedSort;
  let capturedSkip;
  let capturedLimit;
  Appointment.find = (filter) => {
    capturedFilter = filter;
    return {
      sort(value) {
        capturedSort = value;
        return {
          skip(value2) {
            capturedSkip = value2;
            return {
              limit(value3) {
                capturedLimit = value3;
                return Promise.resolve([{ _id: 'appointment-in-range', status: 'Completed' }]);
              },
            };
          },
        };
      },
    };
  };
  Appointment.countDocuments = async (filter) => {
    assert.deepEqual(filter, capturedFilter);
    return 1;
  };

  try {
    const res = mockResponse();
    await listAllAppointments({
      query: {
        status: 'Completed',
        fromDate: '2026-12-01',
        toDate: '2026-12-31',
        page: '2',
        limit: '5',
      },
    }, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedFilter, {
      status: 'Completed',
      appointmentDate: { $gte: '2026-12-01', $lte: '2026-12-31' },
    });
    assert.deepEqual(capturedSort, { appointmentDate: 1, appointmentTime: 1, _id: 1 });
    assert.equal(capturedSkip, 5);
    assert.equal(capturedLimit, 5);
    assert.equal(res.body.pagination.total, 1);
    assert.equal(res.body.data[0].status, 'Completed');
  } finally {
    Appointment.find = originalFind;
    Appointment.countDocuments = originalCountDocuments;
  }
});

test('admin appointment list rejects a reversed date range before querying MongoDB', async () => {
  const originalFind = Appointment.find;
  let queried = false;
  Appointment.find = () => { queried = true; throw new Error('Database should not be queried'); };
  try {
    const res = mockResponse();
    await listAllAppointments({
      query: { fromDate: '2026-12-20', toDate: '2026-12-01' },
    }, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /fromDate cannot be later than toDate/);
    assert.equal(queried, false);
  } finally {
    Appointment.find = originalFind;
  }
});


test('admin status updates accept every transition exposed by the dashboard and reject the rest', async () => {
  const originalFindOneAndUpdate = Appointment.findOneAndUpdate;
  const originalExists = Appointment.exists;
  const allowedTransitions = {
    Pending: ['Pending'],
    Confirmed: ['Pending', 'Confirmed'],
    Completed: ['Confirmed', 'Completed'],
    Cancelled: ['Pending', 'Confirmed', 'Cancelled'],
  };
  const allowedPreviousStatuses = {
    Pending: ['Pending', 'Confirmed', 'Cancelled'],
    Confirmed: ['Confirmed', 'Completed', 'Cancelled'],
    Completed: ['Completed'],
    Cancelled: ['Pending', 'Confirmed', 'Cancelled'],
  };
  let currentStatus;
  let requestedStatus;
  Appointment.findOneAndUpdate = async (filter, update) => {
    assert.equal(filter._id, '507f1f77bcf86cd799439011');
    assert.deepEqual(filter.status.$in, allowedPreviousStatuses[requestedStatus]);
    assert.deepEqual(update, { $set: { status: requestedStatus } });
    return filter.status.$in.includes(currentStatus)
      ? { _id: '507f1f77bcf86cd799439011', status: update.$set.status }
      : null;
  };
  Appointment.exists = async () => true;
  try {
    for (const [fromStatus, nextStatuses] of Object.entries(allowedTransitions)) {
      currentStatus = fromStatus;
      for (requestedStatus of Object.keys(allowedTransitions)) {
        const res = mockResponse();
        await updateAppointmentStatus({
          params: { id: '507f1f77bcf86cd799439011' },
          body: { status: requestedStatus },
        }, res, () => {});

        const shouldAllow = nextStatuses.includes(requestedStatus);
        assert.equal(
          res.statusCode,
          shouldAllow ? 200 : 409,
          `expected ${fromStatus} -> ${requestedStatus} to be ${shouldAllow ? 'allowed' : 'rejected'}`,
        );
      }
    }
  } finally {
    Appointment.findOneAndUpdate = originalFindOneAndUpdate;
    Appointment.exists = originalExists;
  }
});
