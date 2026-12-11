import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';
import { getAppointmentSummary } from '../src/controllers/adminController.js';

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('admin appointment summary groups statuses and fills missing states with zero', async () => {
  const originalAggregate = Appointment.aggregate;
  let pipeline;
  Appointment.aggregate = async (value) => {
    pipeline = value;
    return [
      { _id: 'Confirmed', count: 4 },
      { _id: 'Completed', count: 3 },
      { _id: 'Cancelled', count: 2 },
    ];
  };
  try {
    const res = response();
    await getAppointmentSummary({}, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(pipeline, [
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    assert.deepEqual(res.body.data, {
      total: 9,
      active: 4,
      byStatus: { Pending: 0, Confirmed: 4, Completed: 3, Cancelled: 2 },
    });
  } finally {
    Appointment.aggregate = originalAggregate;
  }
});

test('admin appointment summary forwards database errors to the error handler', async () => {
  const originalAggregate = Appointment.aggregate;
  const failure = new Error('aggregate failed');
  Appointment.aggregate = async () => { throw failure; };
  try {
    let forwarded;
    await getAppointmentSummary({}, response(), (error) => { forwarded = error; });
    assert.equal(forwarded, failure);
  } finally {
    Appointment.aggregate = originalAggregate;
  }
});
