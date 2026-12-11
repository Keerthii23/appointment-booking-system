import test from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { env } from '../src/config/env.js';

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(payload) { this.body = payload; return this; },
});

test('errorHandler maps oversized JSON payloads to HTTP 413', () => {
  const res = response();
  errorHandler({ type: 'entity.too.large', status: 413, message: 'request entity too large' }, {}, res, () => {});
  assert.equal(res.statusCode, 413);
  assert.equal(res.body.message, 'Request body is too large. Please reduce the payload size.');
});

test('errorHandler maps malformed JSON payloads to a safe HTTP 400 response', () => {
  const res = response();
  errorHandler({ type: 'entity.parse.failed', status: 400, message: 'Unexpected token' }, {}, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, 'Request body contains invalid JSON.');
  assert.doesNotMatch(res.body.message, /Unexpected token/);
});

test('errorHandler hides internal server error details in production', () => {
  const originalNodeEnv = env.nodeEnv;
  env.nodeEnv = 'production';
  try {
    const res = response();
    errorHandler(new Error('MongoDB connection failed at db.internal:27017'), {}, res, () => {});
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, 'Internal Server Error');
    assert.doesNotMatch(res.body.message, /MongoDB|db\.internal|27017/);
    assert.equal(Object.hasOwn(res.body, 'stack'), false);
  } finally {
    env.nodeEnv = originalNodeEnv;
  }
});

test('errorHandler preserves detailed server errors in development for debugging', () => {
  const originalNodeEnv = env.nodeEnv;
  env.nodeEnv = 'development';
  try {
    const res = response();
    errorHandler(new Error('Database failure'), {}, res, () => {});
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, 'Database failure');
    assert.match(res.body.stack, /Database failure/);
  } finally {
    env.nodeEnv = originalNodeEnv;
  }
});
