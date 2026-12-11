import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../src/utils/password.js';

const salt = '0123456789abcdef0123456789abcdef';

test('hashPassword creates a salted 64-byte scrypt hash', async () => {
  const stored = await hashPassword('correct horse battery staple', salt);
  const [storedSalt, hash] = stored.split(':');

  assert.equal(storedSalt, salt);
  assert.match(hash, /^[a-f0-9]{128}$/);
  assert.equal(await verifyPassword('correct horse battery staple', stored), true);
});

test('hashPassword uses a different random salt for each hash by default', async () => {
  const first = await hashPassword('same password');
  const second = await hashPassword('same password');

  assert.notEqual(first.split(':')[0], second.split(':')[0]);
  assert.notEqual(first, second);
});

test('verifyPassword performs a dummy derivation when no account hash is available', async () => {
  assert.equal(await verifyPassword('candidate password', undefined), false);
});

test('verifyPassword rejects an incorrect password', async () => {
  const stored = await hashPassword('correct password', salt);

  assert.equal(await verifyPassword('incorrect password', stored), false);
});

test('verifyPassword safely rejects malformed stored hash formats', async (t) => {
  const malformedValues = [
    null,
    undefined,
    '',
    'missing-separator',
    `${salt}:`,
    `short:${'a'.repeat(128)}`,
    `${salt}:${'g'.repeat(128)}`,
    `${salt}:${'a'.repeat(127)}`,
    `${salt}:${'a'.repeat(128)}:extra`,
    123,
  ];

  for (const value of malformedValues) {
    await t.test(String(value), async () => {
      assert.equal(await verifyPassword('any password', value), false);
    });
  }
});

test('verifyPassword rejects a non-string candidate password', async () => {
  const stored = await hashPassword('correct password', salt);

  assert.equal(await verifyPassword(null, stored), false);
});
