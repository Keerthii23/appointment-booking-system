import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';

const validAppointment = {
  userId: '507f1f77bcf86cd799439011',
  customerName: 'Test Customer',
  email: 'customer@example.com',
  phone: '9876543210',
  serviceId: 'general-health-checkup',
  serviceName: 'General Health Check-up',
  appointmentDate: '2099-12-21',
  appointmentTime: '10:30',
};

test('appointment schema accepts valid ISO date and 24-hour time values', async () => {
  const appointment = new Appointment(validAppointment);
  await assert.doesNotReject(appointment.validate());
});

test('appointment schema rejects malformed date and time values', async () => {
  const appointment = new Appointment({
    ...validAppointment,
    appointmentDate: '21-12-2099',
    appointmentTime: '10:30 AM',
  });
  await assert.rejects(appointment.validate(), (error) => {
    assert.ok(error.errors.appointmentDate);
    assert.ok(error.errors.appointmentTime);
    return true;
  });
});

test('appointment schema enforces maximum lengths for customer and service fields', async () => {
  const appointment = new Appointment({
    ...validAppointment,
    customerName: 'c'.repeat(101),
    email: `${'e'.repeat(245)}@example.com`,
    phone: '1'.repeat(21),
    serviceId: 's'.repeat(101),
    serviceName: 'n'.repeat(121),
  });
  await assert.rejects(appointment.validate(), (error) => {
    for (const field of ['customerName', 'email', 'phone', 'serviceId', 'serviceName']) {
      assert.ok(error.errors[field], `expected validation error for ${field}`);
    }
    return true;
  });
});
