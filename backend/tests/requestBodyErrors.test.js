import test from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler } from '../src/middleware/errorHandler.js';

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
