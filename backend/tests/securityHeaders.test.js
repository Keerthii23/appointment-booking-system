import test from 'node:test';
import assert from 'node:assert/strict';
import { securityHeaders } from '../src/middleware/securityHeaders.js';

test('securityHeaders sets conservative browser security headers and continues', () => {
  const headers = new Map();
  const res = {
    setHeader(name, value) { headers.set(name, value); },
  };
  let nextCalled = false;

  securityHeaders({}, res, () => { nextCalled = true; });

  assert.equal(headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(headers.get('X-Frame-Options'), 'DENY');
  assert.equal(headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.equal(headers.get('Permissions-Policy'), 'camera=(), microphone=(), geolocation=()');
  assert.equal(headers.get('Cross-Origin-Resource-Policy'), 'same-site');
  assert.equal(headers.get('Cache-Control'), 'no-store');
  assert.equal(nextCalled, true);
});
