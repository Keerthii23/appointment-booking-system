import test from 'node:test';
import assert from 'node:assert/strict';
import { formatAppointmentTime } from '../src/utils/appointmentTime.js';

test('formats morning appointment times without timezone conversion', () => {
  assert.equal(formatAppointmentTime('09:00'), '09:00 AM');
  assert.equal(formatAppointmentTime('11:15'), '11:15 AM');
});

test('formats afternoon appointment times without timezone conversion', () => {
  assert.equal(formatAppointmentTime('13:45'), '01:45 PM');
  assert.equal(formatAppointmentTime('16:00'), '04:00 PM');
});

test('formats midnight and noon using standard 12-hour clock values', () => {
  assert.equal(formatAppointmentTime('00:00'), '12:00 AM');
  assert.equal(formatAppointmentTime('12:00'), '12:00 PM');
});

test('leaves invalid or non-string values unchanged', () => {
  assert.equal(formatAppointmentTime('25:00'), '25:00');
  assert.equal(formatAppointmentTime('9:00 AM'), '9:00 AM');
  assert.equal(formatAppointmentTime(null), null);
});
