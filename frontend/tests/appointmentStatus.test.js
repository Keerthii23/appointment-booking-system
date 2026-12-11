import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllowedNextStatuses } from '../src/utils/appointmentStatus.js';

test('Pending appointments can remain Pending, be confirmed, or be cancelled', () => {
  assert.deepEqual(getAllowedNextStatuses('Pending'), ['Pending', 'Confirmed', 'Cancelled']);
});

test('Confirmed appointments can remain Confirmed, be completed, or be cancelled', () => {
  assert.deepEqual(getAllowedNextStatuses('Confirmed'), ['Confirmed', 'Completed', 'Cancelled']);
});

test('Completed appointments cannot move to another status', () => {
  assert.deepEqual(getAllowedNextStatuses('Completed'), ['Completed']);
});

test('Cancelled appointments cannot be reopened', () => {
  assert.deepEqual(getAllowedNextStatuses('Cancelled'), ['Cancelled']);
});

test('Unknown appointment statuses expose no transition options', () => {
  assert.deepEqual(getAllowedNextStatuses('Unknown'), []);
});
