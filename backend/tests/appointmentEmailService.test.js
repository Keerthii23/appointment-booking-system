import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppointmentEmailService } from '../src/services/appointmentEmailService.js';

const appointment = {
  customerName: 'Komali',
  email: 'komali@example.com',
  serviceName: 'Consultation',
  appointmentDate: '2026-12-30',
  appointmentTime: '10:00',
  status: 'Confirmed'
};

test('booking confirmation sends appointment details to customer', async () => {
  const messages = [];
  const service = createAppointmentEmailService({
    from: 'bookings@example.com',
    transport: { sendMail: async (message) => messages.push(message) }
  });

  const result = await service.sendBookingConfirmation(appointment);

  assert.equal(result.sent, true);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].to, appointment.email);
  assert.match(messages[0].text, /Consultation/);
  assert.match(messages[0].text, /2026-12-30/);
});

test('status update sends the new appointment status', async () => {
  const messages = [];
  const service = createAppointmentEmailService({
    from: 'bookings@example.com',
    transport: { sendMail: async (message) => messages.push(message) }
  });

  await service.sendStatusUpdate({ ...appointment, status: 'Completed' });

  assert.equal(messages.length, 1);
  assert.match(messages[0].subject, /Completed/);
  assert.match(messages[0].text, /New status: Completed/);
});

test('missing customer email is handled without sending', async () => {
  let sent = false;
  const service = createAppointmentEmailService({
    from: 'bookings@example.com',
    transport: { sendMail: async () => { sent = true; } }
  });

  const result = await service.sendBookingConfirmation({
    ...appointment,
    email: ''
  });

  assert.equal(result.sent, false);
  assert.equal(result.reason, 'missing_email');
  assert.equal(sent, false);
});

test('SMTP transport failures are propagated to the caller', async () => {
  const service = createAppointmentEmailService({
    from: 'bookings@example.com',
    transport: {
      sendMail: async () => { throw new Error('SMTP unavailable'); }
    }
  });

  await assert.rejects(
    service.sendBookingConfirmation(appointment),
    /SMTP unavailable/
  );
});
