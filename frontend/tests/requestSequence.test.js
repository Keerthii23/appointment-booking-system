import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequestSequence } from '../src/utils/requestSequence.js';

test('only the latest overlapping request is considered current', () => {
  const sequence = createRequestSequence();
  const first = sequence.next();
  const second = sequence.next();

  assert.equal(sequence.isCurrent(first), false);
  assert.equal(sequence.isCurrent(second), true);
});

test('invalidating a request sequence prevents pending responses from updating the UI', () => {
  const sequence = createRequestSequence();
  const pendingRequest = sequence.next();

  sequence.invalidate();

  assert.equal(sequence.isCurrent(pendingRequest), false);
});

test('a request started after invalidation becomes the new current request', () => {
  const sequence = createRequestSequence();
  const previous = sequence.next();
  sequence.invalidate();
  const latest = sequence.next();

  assert.equal(sequence.isCurrent(previous), false);
  assert.equal(sequence.isCurrent(latest), true);
});
