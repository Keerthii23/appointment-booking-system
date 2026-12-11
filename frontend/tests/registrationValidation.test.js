import test from 'node:test';
import assert from 'node:assert/strict';
import { PHONE_REGEX } from '../src/utils/registrationValidation.js';

test('registration phone validator accepts numeric and formatted phone numbers', () => {
  assert.equal(PHONE_REGEX.test('9876543210'), true);
  assert.equal(PHONE_REGEX.test('+91 98765-43210'), true);
  assert.equal(PHONE_REGEX.test('(555) 123-4567'), true);
});

test('registration phone validator rejects letters and values outside backend length limits', () => {
  assert.equal(PHONE_REGEX.test('98765abc10'), false);
  assert.equal(PHONE_REGEX.test('123456'), false);
  assert.equal(PHONE_REGEX.test('1234567890123456'), false);
});
