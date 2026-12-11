import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { requireAuth } from '../src/middleware/requireAuth.js';
import { env } from '../src/config/env.js';

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-ci';
const secret = process.env.JWT_SECRET;
env.jwtSecret = secret;

const createToken = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
};

const invoke = (authorization) => {
  const req = { headers: authorization ? { authorization } : {} };
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let continued = false;
  requireAuth(req, res, () => { continued = true; });
  return { req, res, continued };
};

test('requireAuth rejects requests without a bearer token', () => {
  const { res, continued } = invoke('');
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('requireAuth accepts a valid signed token and attaches the account id', () => {
  const token = createToken({ sub: 'user-123', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 600 });
  const { req, res, continued } = invoke(`Bearer ${token}`);
  assert.equal(res.statusCode, 200);
  assert.equal(continued, true);
  assert.deepEqual(req.user, { id: 'user-123' });
});

test('requireAuth rejects expired tokens', () => {
  const token = createToken({ sub: 'user-123', iat: 1, exp: 2 });
  const { res, continued } = invoke(`Bearer ${token}`);
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('requireAuth rejects tokens with a modified signature', () => {
  const token = createToken({ sub: 'user-123', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 600 });
  const corruptedSignature = `${token.slice(0, token.lastIndexOf('.') + 1)}${token[token.lastIndexOf('.') + 1] === 'A' ? 'B' : 'A'}${token.slice(token.lastIndexOf('.') + 2)}`;
  const { res, continued } = invoke(`Bearer ${corruptedSignature}`);
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});
