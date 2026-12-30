import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAppointment,
  cancelAppointment,
  getAppointmentAvailability,
  getAppointments,
  getAppointmentById,
} from '../src/controllers/appointmentController.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import Appointment from '../src/models/Appointment.js';
import User from '../src/models/User.js';
import AppointmentAudit from '../src/models/AppointmentAudit.js';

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

test('createAppointment rejects unknown services and mismatched service names before database access', async () => {
  for (const body of [
    {
      serviceId: 'unlisted-service',
      serviceName: 'Unlisted Service',
      appointmentDate: '2099-12-21',
      appointmentTime: '10:30',
    },
    {
      serviceId: 'general-health-checkup',
      serviceName: 'Premium Health Check-up',
      appointmentDate: '2099-12-21',
      appointmentTime: '10:30',
    },
  ]) {
    const res = createMockRes();
    await createAppointment({ body, user: { id: '507f1f77bcf86cd799439011' } }, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /Service/);
  }
});

test('createAppointment rejects a non-ISO appointment date', async () => {
  const res = createMockRes();
  await createAppointment({
    body: {
      serviceId: 'general-health-checkup',
      serviceName: 'General Health Check-up',
      appointmentDate: 'Dec 20, 2026',
      appointmentTime: '10:30 AM',
    },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /YYYY-MM-DD/);
});

test('createAppointment rejects impossible calendar dates before database access', async () => {
  const res = createMockRes();
  await createAppointment({
    body: {
      serviceId: 'general-health-checkup',
      serviceName: 'General Health Check-up',
      appointmentDate: '2026-02-30',
      appointmentTime: '10:30',
    },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /valid current or future date/);
});

test('createAppointment rejects an invalid 24-hour time', async () => {
  const res = createMockRes();
  await createAppointment({
    body: {
      serviceId: 'general-health-checkup',
      serviceName: 'General Health Check-up',
      appointmentDate: '2026-12-20',
      appointmentTime: '25:90',
    },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /HH:mm/);
});

test('createAppointment rejects times outside the published availability slots', async () => {
  const res = createMockRes();
  await createAppointment({
    body: {
      serviceId: 'general-health-checkup',
      serviceName: 'General Health Check-up',
      appointmentDate: '2099-12-21',
      appointmentTime: '12:00',
    },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /available appointment time/);
});

test('createAppointment rejects Sunday bookings', async () => {
  const res = createMockRes();
  await createAppointment({
    body: {
      serviceId: 'general-health-checkup',
      serviceName: 'General Health Check-up',
      appointmentDate: '2099-12-20',
      appointmentTime: '10:30',
    },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /Sundays/);
});


test('getAppointments rejects invalid pagination values', async () => {
  const res = createMockRes();
  await getAppointments({
    query: { page: '0', limit: '20' },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /positive/);
});

test('getAppointments rejects page and limit products beyond safe integer precision', async () => {
  const res = createMockRes();
  await getAppointments({
    query: { page: '9007199254740991', limit: '2' },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
});

test('getAppointments caps page size at 100', async () => {
  const res = createMockRes();
  await getAppointments({
    query: { page: '1', limit: '101' },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /between 1 and 100/);
});

test('getAppointments returns paginated records and metadata scoped to the user', async () => {
  const originalFind = Appointment.find;
  const originalCountDocuments = Appointment.countDocuments;
  let capturedFilter;
  let capturedSort;
  let capturedSkip;
  let capturedLimit;
  const rows = [{ _id: 'appointment-1' }, { _id: 'appointment-2' }];
  Appointment.find = (filter) => {
    capturedFilter = filter;
    return {
      sort(value) {
        capturedSort = value;
        return {
          skip(value) {
            capturedSkip = value;
            return {
              limit(value2) {
                capturedLimit = value2;
                return { lean: () => Promise.resolve(rows) };
              },
            };
          },
        };
      },
    };
  };
  Appointment.countDocuments = async (filter) => {
    assert.deepEqual(filter, capturedFilter);
    return 42;
  };

  try {
    const res = createMockRes();
    await getAppointments({
      query: { page: '2', limit: '10' },
      user: { id: '507f1f77bcf86cd799439011' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedFilter, { userId: '507f1f77bcf86cd799439011' });
    assert.deepEqual(capturedSort, { createdAt: -1, _id: -1 });
    assert.equal(capturedSkip, 10);
    assert.equal(capturedLimit, 10);
    assert.equal(res.body.pagination.total, 42);
    assert.equal(res.body.pagination.totalPages, 5);
    assert.equal(res.body.pagination.hasNextPage, true);
    assert.equal(res.body.pagination.hasPreviousPage, true);
    assert.deepEqual(res.body.data, rows);
  } finally {
    Appointment.find = originalFind;
    Appointment.countDocuments = originalCountDocuments;
  }
});

test('getAppointmentById scopes the lookup to the signed-in account', async () => {
  const originalFindOne = Appointment.findOne;
  const appointmentId = '507f1f77bcf86cd799439012';
  const userId = '507f1f77bcf86cd799439011';
  let capturedFilter;
  Appointment.findOne = async (filter) => {
    capturedFilter = filter;
    return null;
  };

  try {
    const res = createMockRes();
    await getAppointmentById({
      params: { id: appointmentId },
      user: { id: userId },
    }, res, () => {});
    assert.equal(res.statusCode, 404);
    assert.deepEqual(capturedFilter, { _id: appointmentId, userId });
  } finally {
    Appointment.findOne = originalFindOne;
  }
});

test('getAppointmentById returns the record when it belongs to the signed-in account', async () => {
  const originalFindOne = Appointment.findOne;
  const appointment = { _id: '507f1f77bcf86cd799439012', status: 'Confirmed' };
  let capturedFilter;
  Appointment.findOne = async (filter) => {
    capturedFilter = filter;
    return appointment;
  };

  try {
    const res = createMockRes();
    await getAppointmentById({
      params: { id: appointment._id },
      user: { id: '507f1f77bcf86cd799439011' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.data, appointment);
    assert.equal(capturedFilter.userId, '507f1f77bcf86cd799439011');
  } finally {
    Appointment.findOne = originalFindOne;
  }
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

test('appointment schema has a unique index for each service date and time slot', () => {
  const indexes = Appointment.schema.indexes();
  const slotIndex = indexes.find(([keys, options]) => options.name === 'unique_service_appointment_slot');
  assert.ok(slotIndex, 'expected a unique appointment slot index');
  assert.deepEqual(slotIndex[0], { serviceId: 1, appointmentDate: 1, appointmentTime: 1 });
  assert.equal(slotIndex[1].unique, true);
  assert.deepEqual(slotIndex[1].partialFilterExpression, { status: { $in: ['Confirmed', 'Pending'] } });
});

test('createAppointment returns HTTP 409 when the database rejects a duplicate slot', async () => {
  const originalFindById = User.findById;
  const originalCreate = Appointment.create;
  User.findById = async () => ({
    _id: '507f1f77bcf86cd799439011',
    fullName: 'Test Customer',
    email: 'customer@example.com',
    phone: '9876543210',
  });
  Appointment.create = async () => {
    const error = new Error('duplicate key');
    error.code = 11000;
    throw error;
  };

  try {
    const res = createMockRes();
    await createAppointment({
      body: {
        serviceId: 'general-health-checkup',
        serviceName: 'General Health Check-up',
        appointmentDate: '2099-12-21',
        appointmentTime: '10:30',
      },
      user: { id: '507f1f77bcf86cd799439011' },
    }, res, () => {});
    assert.equal(res.statusCode, 409);
    assert.match(res.body.message, /just been booked/);
  } finally {
    User.findById = originalFindById;
    Appointment.create = originalCreate;
  }
});

test('getAppointmentAvailability validates the requested date and service', async () => {
  const res = createMockRes();
  await getAppointmentAvailability({ query: { serviceId: '', date: '2026-12-20' } }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /service ID and date/);
});

test('getAppointmentAvailability rejects impossible calendar dates before querying MongoDB', async () => {
  const originalFind = Appointment.find;
  let queried = false;
  Appointment.find = () => { queried = true; throw new Error('Invalid dates must not query MongoDB'); };
  try {
    const res = createMockRes();
    await getAppointmentAvailability({
      query: { serviceId: 'general-health-checkup', date: '2026-02-30' },
    }, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /valid calendar date/);
    assert.equal(queried, false);
  } finally {
    Appointment.find = originalFind;
  }
});

test('getAppointmentAvailability rejects service IDs outside the catalog before querying MongoDB', async () => {
  const originalFind = Appointment.find;
  let queried = false;
  Appointment.find = () => { queried = true; throw new Error('Database should not be queried'); };
  try {
    const res = createMockRes();
    await getAppointmentAvailability({
      query: { serviceId: 'unlisted-service', date: '2099-12-21' },
    }, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(queried, false);
  } finally {
    Appointment.find = originalFind;
  }
});

test('getAppointmentAvailability returns no Sunday slots without querying MongoDB', async () => {
  const originalFind = Appointment.find;
  let queried = false;
  Appointment.find = () => {
    queried = true;
    throw new Error('Sunday availability should not query MongoDB');
  };

  try {
    const res = createMockRes();
    await getAppointmentAvailability({
      query: { serviceId: 'general-health-checkup', date: '2099-12-20' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.data.slots, []);
    assert.equal(queried, false);
  } finally {
    Appointment.find = originalFind;
  }
});

test('getAppointmentAvailability marks only active database bookings unavailable', async () => {
  const originalFind = Appointment.find;
  let capturedFilter;
  Appointment.find = (filter) => {
    capturedFilter = filter;
    return {
      select() {
        return {
          lean: async () => [{ appointmentTime: '09:00' }, { appointmentTime: '10:30' }],
        };
      },
    };
  };

  try {
    const res = createMockRes();
    await getAppointmentAvailability({
      query: { serviceId: 'general-health-checkup', date: '2099-12-21' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedFilter, {
      serviceId: 'general-health-checkup',
      appointmentDate: '2099-12-21',
      status: { $in: ['Pending', 'Confirmed'] },
    });
    const morningSlot = res.body.data.slots.find((slot) => slot.time === '09:00');
    const nextSlot = res.body.data.slots.find((slot) => slot.time === '09:45');
    assert.equal(morningSlot.available, false);
    assert.equal(nextSlot.available, true);
  } finally {
    Appointment.find = originalFind;
  }
});

test('cancelAppointment updates only an active appointment owned by the signed-in user', async () => {
  const originalFindOneAndUpdate = Appointment.findOneAndUpdate;
  const originalAuditCreate = AppointmentAudit.create;
  AppointmentAudit.create = async () => {};
  let capturedFilter;
  Appointment.findOneAndUpdate = async (filter, update, options) => {
    capturedFilter = filter;
    assert.deepEqual(update, { $set: { status: 'Cancelled' } });
    assert.equal(options.returnDocument, 'before');
    return { _id: '507f1f77bcf86cd799439012', userId: '507f1f77bcf86cd799439011', status: 'Confirmed' };
  };

  try {
    const res = createMockRes();
    await cancelAppointment({
      params: { id: '507f1f77bcf86cd799439012' },
      user: { id: '507f1f77bcf86cd799439011' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.status, 'Cancelled');
    assert.equal(capturedFilter.userId, '507f1f77bcf86cd799439011');
    assert.deepEqual(capturedFilter.status, { $in: ['Confirmed', 'Pending'] });
  } finally {
    Appointment.findOneAndUpdate = originalFindOneAndUpdate;
    AppointmentAudit.create = originalAuditCreate;
  }
});

test('cancelAppointment rejects invalid appointment IDs', async () => {
  const res = createMockRes();
  await cancelAppointment({ params: { id: 'bad-id' }, user: { id: '507f1f77bcf86cd799439011' } }, res, () => {});
  assert.equal(res.statusCode, 400);
});

test('createAppointment rejects non-string service fields without throwing', async () => {
  const res = createMockRes();
  await createAppointment({
    body: {
      serviceId: 42,
      serviceName: { name: 'General Health Check-up' },
      appointmentDate: '2099-12-21',
      appointmentTime: '10:30',
    },
    user: { id: '507f1f77bcf86cd799439011' },
  }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /Service/);
});

test('createAppointment rejects service identifiers and names beyond their limits', async () => {
  for (const body of [
    { serviceId: 'x'.repeat(101), serviceName: 'General Health Check-up', appointmentDate: '2099-12-21', appointmentTime: '10:30' },
    { serviceId: 'general-health-checkup', serviceName: 'x'.repeat(121), appointmentDate: '2099-12-21', appointmentTime: '10:30' },
  ]) {
    const res = createMockRes();
    await createAppointment({ body, user: { id: '507f1f77bcf86cd799439011' } }, res, () => {});
    assert.equal(res.statusCode, 400);
  }
});

test('cancelAppointment returns 409 when the owned appointment is already completed', async () => {
  const originalFindOneAndUpdate = Appointment.findOneAndUpdate;
  const originalFindOne = Appointment.findOne;
  Appointment.findOneAndUpdate = async () => null;
  Appointment.findOne = () => ({
    select() { return { lean: async () => ({ status: 'Completed' }) }; },
  });
  try {
    const res = createMockRes();
    await cancelAppointment({
      params: { id: '507f1f77bcf86cd799439011' },
      user: { id: '507f1f77bcf86cd799439012' },
    }, res, () => {});
    assert.equal(res.statusCode, 409);
    assert.match(res.body.message, /Completed/);
  } finally {
    Appointment.findOneAndUpdate = originalFindOneAndUpdate;
    Appointment.findOne = originalFindOne;
  }
});

test('cancelAppointment preserves 404 for appointments not owned by the user', async () => {
  const originalFindOneAndUpdate = Appointment.findOneAndUpdate;
  const originalFindOne = Appointment.findOne;
  Appointment.findOneAndUpdate = async () => null;
  Appointment.findOne = () => ({
    select() { return { lean: async () => null }; },
  });
  try {
    const res = createMockRes();
    await cancelAppointment({
      params: { id: '507f1f77bcf86cd799439011' },
      user: { id: '507f1f77bcf86cd799439012' },
    }, res, () => {});
    assert.equal(res.statusCode, 404);
  } finally {
    Appointment.findOneAndUpdate = originalFindOneAndUpdate;
    Appointment.findOne = originalFindOne;
  }
});

test('getAppointmentAvailability rejects dates in the past before querying MongoDB', async () => {
  const originalFind = Appointment.find;
  let queried = false;
  Appointment.find = () => { queried = true; throw new Error('Database should not be queried'); };
  try {
    const res = createMockRes();
    await getAppointmentAvailability({ query: { serviceId: 'general-health-checkup', date: '2000-01-01' } }, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /today or a future date/);
    assert.equal(queried, false);
  } finally {
    Appointment.find = originalFind;
  }
});

test('getAppointmentAvailability rejects oversized service identifiers before querying MongoDB', async () => {
  const originalFind = Appointment.find;
  let queried = false;
  Appointment.find = () => { queried = true; throw new Error('Database should not be queried'); };
  try {
    const res = createMockRes();
    await getAppointmentAvailability({
      query: { serviceId: 's'.repeat(101), date: '2099-12-21' },
    }, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(queried, false);
  } finally {
    Appointment.find = originalFind;
  }
});


test('getAppointments rejects unsupported customer status filters before querying', async () => {
  const originalFind = Appointment.find;
  let queried = false;
  Appointment.find = () => { queried = true; throw new Error('Database should not be queried'); };
  try {
    const res = createMockRes();
    await getAppointments({
      query: { page: '1', limit: '10', status: 'Archived' },
      user: { id: '507f1f77bcf86cd799439011' },
    }, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /Invalid appointment status/);
    assert.equal(queried, false);
  } finally {
    Appointment.find = originalFind;
  }
});

test('getAppointments applies the requested status without removing the account ownership scope', async () => {
  const originalFind = Appointment.find;
  const originalCountDocuments = Appointment.countDocuments;
  let capturedFilter;
  Appointment.find = (filter) => {
    capturedFilter = filter;
    return {
      sort: () => ({
        skip: () => ({
          limit: () => ({ lean: async () => [{ _id: 'completed-appointment', status: 'Completed' }] }),
        }),
      }),
    };
  };
  Appointment.countDocuments = async (filter) => {
    assert.deepEqual(filter, capturedFilter);
    return 1;
  };
  try {
    const res = createMockRes();
    await getAppointments({
      query: { page: '1', limit: '10', status: 'Completed' },
      user: { id: '507f1f77bcf86cd799439011' },
    }, res, () => {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedFilter, {
      userId: '507f1f77bcf86cd799439011',
      status: 'Completed',
    });
    assert.equal(res.body.pagination.total, 1);
    assert.equal(res.body.data[0].status, 'Completed');
  } finally {
    Appointment.find = originalFind;
    Appointment.countDocuments = originalCountDocuments;
  }
});


test('getAppointmentById does not create a cancellation audit event when reading a record', async () => {
  const originalFindOne = Appointment.findOne;
  const originalAuditCreate = AppointmentAudit.create;
  const appointment = { _id: '507f1f77bcf86cd799439012', status: 'Confirmed' };
  let auditWrites = 0;
  Appointment.findOne = async () => appointment;
  AppointmentAudit.create = async () => { auditWrites += 1; };

  try {
    const res = createMockRes();
    await getAppointmentById({
      params: { id: appointment._id },
      user: { id: '507f1f77bcf86cd799439011' },
    }, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.data, appointment);
    assert.equal(auditWrites, 0, 'a read request must not write a cancellation audit event');
  } finally {
    Appointment.findOne = originalFindOne;
    AppointmentAudit.create = originalAuditCreate;
  }
});

test('cancelAppointment records the previous and new status in the audit trail', async () => {
  const originalFindOneAndUpdate = Appointment.findOneAndUpdate;
  const originalAuditCreate = AppointmentAudit.create;
  const previousAppointment = {
    _id: '507f1f77bcf86cd799439012',
    userId: '507f1f77bcf86cd799439011',
    status: 'Confirmed',
  };
  let auditEvent;
  Appointment.findOneAndUpdate = async (_filter, _update, options) => {
    assert.equal(options.returnDocument, 'before');
    return { ...previousAppointment };
  };
  AppointmentAudit.create = async (event) => { auditEvent = event; };

  try {
    const res = createMockRes();
    await cancelAppointment({
      params: { id: previousAppointment._id },
      user: { id: previousAppointment.userId },
    }, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.status, 'Cancelled');
    assert.equal(auditEvent.action, 'CANCELLED');
    assert.equal(auditEvent.actorId, previousAppointment.userId);
    assert.equal(auditEvent.actorRole, 'customer');
    assert.deepEqual(auditEvent.previousValues, { status: 'Confirmed' });
    assert.deepEqual(auditEvent.newValues, { status: 'Cancelled' });
  } finally {
    Appointment.findOneAndUpdate = originalFindOneAndUpdate;
    AppointmentAudit.create = originalAuditCreate;
  }
});
