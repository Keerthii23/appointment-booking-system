import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllowedNextStatuses } from '../src/utils/appointmentStatus.js';

test('Pending appointments can remain Pending but cannot skip directly to another state', () => {
  assert.deepEqual(getAllowedNextStatuses('Pending'), ['Pending']);
});

test('Confirmed appointments can remain Confirmed or move to Pending', () => {
  assert.deepEqual(getAllowedNextStatuses('Confirmed'), ['Pending', 'Confirmed']);
});

test('Completed appointments can remain Completed or return to Confirmed', () => {
  assert.deepEqual(getAllowedNextStatuses('Completed'), ['Confirmed', 'Completed']);
});

test('Cancelled appointments can remain Cancelled or be reopened to an active state', () => {
  assert.deepEqual(getAllowedNextStatuses('Cancelled'), ['Pending', 'Confirmed', 'Cancelled']);
});

test('Unknown appointment statuses expose no transition options', () => {
  assert.deepEqual(getAllowedNextStatuses('Unknown'), []);
});
