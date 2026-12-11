import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { getReadinessStatus } from '../src/controllers/healthController.js';

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(payload) { this.body = payload; return this; },
});

test('readiness probe returns 503 while MongoDB is disconnected', () => {
  const originalState = mongoose.connection.readyState;
  mongoose.connection.readyState = 0;
  try {
    const res = createResponse();
    getReadinessStatus({}, res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.status, 'not_ready');
    assert.equal(res.body.checks.database, 'disconnected');
    assert.ok(Number.isFinite(Date.parse(res.body.timestamp)));
  } finally {
    mongoose.connection.readyState = originalState;
  }
});

test('readiness probe returns 200 when MongoDB is connected', () => {
  const originalState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  try {
    const res = createResponse();
    getReadinessStatus({}, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.status, 'ready');
    assert.equal(res.body.checks.database, 'connected');
  } finally {
    mongoose.connection.readyState = originalState;
  }
});
