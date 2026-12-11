import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';

test('appointment availability index covers service, date, status, and time', () => {
  const indexes = Appointment.schema.indexes();
  const availabilityIndex = indexes.find(([, options]) => options.name === 'appointment_availability_lookup');

  assert.ok(availabilityIndex, 'expected an appointment availability lookup index');
  assert.deepEqual(availabilityIndex[0], {
    serviceId: 1,
    appointmentDate: 1,
    status: 1,
    appointmentTime: 1,
  });
});
