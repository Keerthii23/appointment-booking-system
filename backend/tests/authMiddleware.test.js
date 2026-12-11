import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { requireAuth } from '../src/middleware/requireAuth.js';
import { env } from '../src/config/env.js';

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-ci';
const secret = process.env.JWT_SECRET;
env.jwtSecret = secret;

const createToken = (payload, header = { alg: 'HS256', typ: 'JWT' }) => {
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret).update(`${encodedHeader}.${body}`).digest('base64url');
  return `${encodedHeader}.${body}.${signature}`;
};

const validClaims = (overrides = {}) => {
  const now = Math.floor(Date.now() / 1000);
  return { sub: 'user-123', iat: now, exp: now + 600, ...overrides };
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
  const token = createToken(validClaims());
  const { req, res, continued } = invoke(`Bearer ${token}`);
  assert.equal(res.statusCode, 200);
  assert.equal(continued, true);
  assert.deepEqual(req.user, { id: 'user-123' });
});

test('requireAuth rejects expired tokens', () => {
  const token = createToken(validClaims({ iat: 1, exp: 2 }));
  const { res, continued } = invoke(`Bearer ${token}`);
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('requireAuth rejects tokens with a modified signature', () => {
  const token = createToken(validClaims());
  const signatureStart = token.lastIndexOf('.') + 1;
  const corruptedSignature = `${token.slice(0, signatureStart)}${token[signatureStart] === 'A' ? 'B' : 'A'}${token.slice(signatureStart + 1)}`;
  const { res, continued } = invoke(`Bearer ${corruptedSignature}`);
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('requireAuth rejects tokens that declare an unexpected signing algorithm', () => {
  const token = createToken(validClaims(), { alg: 'none', typ: 'JWT' });
  const { res, continued } = invoke(`Bearer ${token}`);
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('requireAuth rejects tokens without an integer expiry claim', () => {
  const token = createToken(validClaims({ exp: 'tomorrow' }));
  const { res, continued } = invoke(`Bearer ${token}`);
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('requireAuth rejects tokens with an empty subject', () => {
  const token = createToken(validClaims({ sub: '   ' }));
  const { res, continued } = invoke(`Bearer ${token}`);
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('requireAuth rejects tokens issued too far in the future', () => {
  const now = Math.floor(Date.now() / 1000);
  const token = createToken(validClaims({ iat: now + 120, exp: now + 900 }));
  const { res, continued } = invoke(`Bearer ${token}`);
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('requireAuth rejects malformed authorization headers with extra values', () => {
  const token = createToken(validClaims());
  const { res, continued } = invoke(`Bearer ${token} unexpected`);
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});
