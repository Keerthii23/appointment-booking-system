import test from 'node:test';
import assert from 'node:assert/strict';
import { isSelectableAppointmentDate } from '../src/utils/appointmentDate.js';

test('appointment date selection allows weekdays from today onward', () => {
  const today = new Date(2026, 11, 11);
  assert.equal(isSelectableAppointmentDate(new Date(2026, 11, 11), today), true);
  assert.equal(isSelectableAppointmentDate(new Date(2026, 11, 14), today), true);
});

test('appointment date selection rejects Sundays because the clinic is closed', () => {
  const today = new Date(2026, 11, 11);
  assert.equal(new Date(2026, 11, 13).getDay(), 0);
  assert.equal(isSelectableAppointmentDate(new Date(2026, 11, 13), today), false);
});

test('appointment date selection rejects dates before today', () => {
  const today = new Date(2026, 11, 11);
  assert.equal(isSelectableAppointmentDate(new Date(2026, 11, 10), today), false);
});

test('appointment date selection rejects invalid date inputs', () => {
  const today = new Date(2026, 11, 11);
  assert.equal(isSelectableAppointmentDate(null, today), false);
  assert.equal(isSelectableAppointmentDate(new Date('invalid'), today), false);
  assert.equal(isSelectableAppointmentDate(new Date(2026, 11, 12), new Date('invalid')), false);
});
