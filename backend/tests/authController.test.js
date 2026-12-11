import test from 'node:test';
import assert from 'node:assert/strict';
import { register, login } from '../src/controllers/authController.js';
import { env } from '../src/config/env.js';
import User from '../src/models/User.js';
import { hashPassword } from '../src/utils/password.js';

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

test('register normalizes email, hashes the password, and returns only public user fields', async () => {
  const originalSecret = env.jwtSecret;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  let capturedFilter;
  let capturedAccount;
  env.jwtSecret = 'test-secret';
  User.findOne = async (filter) => {
    capturedFilter = filter;
    return null;
  };
  User.create = async (account) => {
    capturedAccount = account;
    return {
      _id: '507f1f77bcf86cd799439011',
      ...account,
      role: 'customer',
    };
  };

  try {
    const res = createRes();
    await register({
      body: {
        fullName: 'Jane Doe',
        email: '  Jane@Example.com ',
        phone: '9876543210',
        password: 'correct-horse-battery',
      },
    }, res, (error) => { throw error; });

    assert.equal(res.statusCode, 201);
    assert.deepEqual(capturedFilter, { email: 'jane@example.com' });
    assert.equal(capturedAccount.email, 'jane@example.com');
    assert.notEqual(capturedAccount.passwordHash, 'correct-horse-battery');
    assert.equal(res.body.data.user.id, '507f1f77bcf86cd799439011');
    assert.equal(res.body.data.user.email, 'jane@example.com');
    assert.equal(res.body.data.user.role, 'customer');
    assert.equal(Object.hasOwn(res.body.data.user, 'passwordHash'), false);
    assert.equal(res.body.data.token.split('.').length, 3);
  } finally {
    env.jwtSecret = originalSecret;
    User.findOne = originalFindOne;
    User.create = originalCreate;
  }
});

test('register returns conflict when the normalized email already exists', async () => {
  const originalSecret = env.jwtSecret;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  let createCalled = false;
  env.jwtSecret = 'test-secret';
  User.findOne = async () => ({ _id: 'existing-user' });
  User.create = async () => { createCalled = true; };

  try {
    const res = createRes();
    await register({
      body: {
        fullName: 'Jane Doe',
        email: 'JANE@example.com',
        phone: '9876543210',
        password: 'correct-horse-battery',
      },
    }, res, (error) => { throw error; });
    assert.equal(res.statusCode, 409);
    assert.equal(createCalled, false);
  } finally {
    env.jwtSecret = originalSecret;
    User.findOne = originalFindOne;
    User.create = originalCreate;
  }
});

test('login verifies the stored password hash and returns no password hash to the client', async () => {
  const originalSecret = env.jwtSecret;
  const originalFindOne = User.findOne;
  const passwordHash = await hashPassword('correct-horse-battery');
  const user = {
    _id: '507f1f77bcf86cd799439011',
    fullName: 'Jane Doe',
    email: 'jane@example.com',
    phone: '9876543210',
    passwordHash,
    role: 'customer',
  };
  let capturedFilter;
  env.jwtSecret = 'test-secret';
  User.findOne = (filter) => ({
    select: async (fields) => {
      capturedFilter = { filter, fields };
      return user;
    },
  });

  try {
    const res = createRes();
    await login({
      body: { email: ' JANE@Example.com ', password: 'correct-horse-battery' },
    }, res, (error) => { throw error; });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedFilter, {
      filter: { email: 'jane@example.com' },
      fields: '+passwordHash',
    });
    assert.equal(res.body.data.user.email, 'jane@example.com');
    assert.equal(Object.hasOwn(res.body.data.user, 'passwordHash'), false);
    assert.equal(res.body.data.token.split('.').length, 3);
  } finally {
    env.jwtSecret = originalSecret;
    User.findOne = originalFindOne;
  }
});

test('login rejects an incorrect password with a generic unauthorized response', async () => {
  const originalSecret = env.jwtSecret;
  const originalFindOne = User.findOne;
  const passwordHash = await hashPassword('correct-horse-battery');
  env.jwtSecret = 'test-secret';
  User.findOne = () => ({
    select: async () => ({
      _id: '507f1f77bcf86cd799439011',
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      phone: '9876543210',
      passwordHash,
      role: 'customer',
    }),
  });

  try {
    const res = createRes();
    await login({
      body: { email: 'jane@example.com', password: 'incorrect-password' },
    }, res, (error) => { throw error; });
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.message, 'Invalid email or password.');
  } finally {
    env.jwtSecret = originalSecret;
    User.findOne = originalFindOne;
  }
});

test('register maps a concurrent duplicate-email database conflict to HTTP 409', async () => {
  const originalSecret = env.jwtSecret;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  env.jwtSecret = 'test-secret';
  User.findOne = async () => null;
  User.create = async () => {
    const error = new Error('duplicate key');
    error.code = 11000;
    error.keyPattern = { email: 1 };
    throw error;
  };

  try {
    const res = createRes();
    await register({
      body: {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        phone: '9876543210',
        password: 'correct-horse-battery',
      },
    }, res, (error) => { throw error; });
    assert.equal(res.statusCode, 409);
    assert.equal(res.body.message, 'An account with this email already exists.');
  } finally {
    env.jwtSecret = originalSecret;
    User.findOne = originalFindOne;
    User.create = originalCreate;
  }
});

test('login returns the same unauthorized response for an unknown email', async () => {
  const originalSecret = env.jwtSecret;
  const originalFindOne = User.findOne;
  env.jwtSecret = 'test-secret';
  User.findOne = () => ({ select: async () => null });

  try {
    const res = createRes();
    await login({
      body: { email: 'unknown@example.com', password: 'correct-horse-battery' },
    }, res, (error) => { throw error; });
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.message, 'Invalid email or password.');
  } finally {
    env.jwtSecret = originalSecret;
    User.findOne = originalFindOne;
  }
});
