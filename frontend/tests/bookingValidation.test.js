import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBookingForm } from '../src/utils/bookingValidation.js';

test('validateBookingForm flags all missing required fields', () => {
  const errors = validateBookingForm({
    selectedService: null,
    selectedDate: null,
    selectedTime: null,
    customer: { fullName: '', email: '', phone: '' },
  });

  assert.equal(errors.service, 'Please select a service.');
  assert.equal(errors.date, 'Please select an appointment date.');
  assert.equal(errors.time, 'Please select an available time slot.');
  assert.equal(errors.fullName, 'Full name is required.');
  assert.equal(errors.email, 'Email address is required.');
  assert.equal(errors.phone, 'Phone number is required.');
});

test('validateBookingForm flags invalid email and phone formats', () => {
  const errors = validateBookingForm({
    selectedService: { id: 'svc-1', name: 'Check-up' },
    selectedDate: new Date('2026-12-20'),
    selectedTime: '10:30 AM',
    customer: {
      fullName: 'Jane Doe',
      email: 'invalid-email',
      phone: '123',
    },
  });

  assert.equal(errors.email, 'Please enter a valid email address.');
  assert.equal(errors.phone, 'Please enter a valid phone number.');
});

test('validateBookingForm returns no errors for valid input', () => {
  const errors = validateBookingForm({
    selectedService: { id: 'svc-1', name: 'Check-up' },
    selectedDate: new Date('2026-12-20'),
    selectedTime: '10:30 AM',
    customer: {
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      phone: '+1 (555) 123-4567',
    },
  });

  assert.deepEqual(errors, {});
});
