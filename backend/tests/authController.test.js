import test from 'node:test';
import assert from 'node:assert/strict';
import { register, login } from '../src/controllers/authController.js';
import { env } from '../src/config/env.js';

const createRes = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('register returns service unavailable when JWT authentication is not configured', async () => {
  const originalSecret = env.jwtSecret;
  env.jwtSecret = '';
  try {
    const res = createRes();
    await register({ body: {} }, res, (error) => { throw error; });
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.status, 'error');
    assert.match(res.body.message, /not configured/);
  } finally {
    env.jwtSecret = originalSecret;
  }
});

test('login returns service unavailable when JWT authentication is not configured', async () => {
  const originalSecret = env.jwtSecret;
  env.jwtSecret = '';
  try {
    const res = createRes();
    await login({ body: {} }, res, (error) => { throw error; });
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.status, 'error');
    assert.match(res.body.message, /not configured/);
  } finally {
    env.jwtSecret = originalSecret;
  }
});

test('register rejects invalid account fields before accessing the database', async () => {
  const originalSecret = env.jwtSecret;
  env.jwtSecret = 'test-secret';
  try {
    const invalidBodies = [
      {},
      { fullName: 'Test User', email: 'not-an-email', phone: '9876543210', password: 'password123' },
      { fullName: 'Test User', email: 'test@example.com', phone: 'invalid', password: 'password123' },
      { fullName: 'Test User', email: 'test@example.com', phone: '9876543210', password: 'short' },
      { fullName: 'x'.repeat(101), email: 'test@example.com', phone: '9876543210', password: 'password123' },
      { fullName: 42, email: 'test@example.com', phone: '9876543210', password: 'password123' },
    ];

    for (const body of invalidBodies) {
      const res = createRes();
      await register({ body }, res, (error) => { throw error; });
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.status, 'error');
    }
  } finally {
    env.jwtSecret = originalSecret;
  }
});

test('login rejects malformed credentials before accessing the database', async () => {
  const originalSecret = env.jwtSecret;
  env.jwtSecret = 'test-secret';
  try {
    for (const body of [
      {},
      { email: 'not-an-email', password: 'password123' },
      { email: 'test@example.com', password: '' },
      { email: 42, password: 'password123' },
      { email: 'test@example.com', password: 42 },
    ]) {
      const res = createRes();
      await login({ body }, res, (error) => { throw error; });
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.status, 'error');
    }
  } finally {
    env.jwtSecret = originalSecret;
  }
});
