import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';

test('appointment history index supports user-scoped newest-first queries', () => {
  const indexes = Appointment.schema.indexes();
  const historyIndex = indexes.find(([, options]) => options.name === 'customer_appointment_history');

  assert.ok(historyIndex, 'expected a customer appointment history index');
  assert.deepEqual(historyIndex[0], { userId: 1, createdAt: -1, _id: -1 });
});

test('admin schedule index supports chronological ordering and stable pagination', () => {
  const indexes = Appointment.schema.indexes();
  const scheduleIndex = indexes.find(([, options]) => options.name === 'admin_appointment_schedule');

  assert.ok(scheduleIndex, 'expected an admin appointment schedule index');
  assert.deepEqual(scheduleIndex[0], {
    appointmentDate: 1,
    appointmentTime: 1,
    _id: 1,
  });
});

test('customer status-history index supports user and status filters with stable newest-first sorting', () => {
  const indexes = Appointment.schema.indexes();
  const statusHistoryIndex = indexes.find(([, options]) => options.name === 'customer_status_appointment_history');

  assert.ok(statusHistoryIndex, 'expected a customer status-history index');
  assert.deepEqual(statusHistoryIndex[0], {
    userId: 1,
    status: 1,
    createdAt: -1,
    _id: -1,
  });
});

test('admin status schedule index supports status filtering and chronological pagination', () => {
  const indexes = Appointment.schema.indexes();
  const statusScheduleIndex = indexes.find(([, options]) => options.name === 'admin_status_appointment_schedule');

  assert.ok(statusScheduleIndex, 'expected an admin status schedule index');
  assert.deepEqual(statusScheduleIndex[0], {
    status: 1,
    appointmentDate: 1,
    appointmentTime: 1,
    _id: 1,
  });
});
