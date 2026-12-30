import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeCsvCell,
  appointmentsToCsv
} from '../src/controllers/adminController.js';

test('CSV cells escape commas, quotes and line breaks', () => {
  assert.equal(escapeCsvCell('Smith, John'), '"Smith, John"');
  assert.equal(escapeCsvCell('He said "hello"'), '"He said ""hello"""');
  assert.equal(escapeCsvCell('line one\nline two'), '"line one\nline two"');
});

test('CSV cells protect spreadsheet formulas', () => {
  assert.equal(escapeCsvCell('=1+1'), '"\'=1+1"');
  assert.equal(escapeCsvCell('  @SUM(A1:A2)'), '"\'  @SUM(A1:A2)"');
});

test('CSV export includes appointment headers and values', () => {
  const csv = appointmentsToCsv([{
    _id: 'abc123',
    customerName: 'Komali',
    email: 'komali@example.com',
    phone: '9999999999',
    serviceName: 'Consultation',
    serviceId: 'service1',
    appointmentDate: '2026-12-30',
    appointmentTime: '10:00',
    status: 'Confirmed',
    createdAt: '2026-12-29T10:00:00.000Z'
  }]);

  assert.match(csv, /Appointment ID/);
  assert.match(csv, /Customer Name/);
  assert.match(csv, /Komali/);
  assert.match(csv, /Confirmed/);
  assert.match(csv, /2026-12-30/);
});

test('empty CSV export still contains the header row', () => {
  const csv = appointmentsToCsv([]);
  assert.match(csv, /^"Appointment ID"/);
  assert.equal(csv.trim().split('\r\n').length, 1);
});
