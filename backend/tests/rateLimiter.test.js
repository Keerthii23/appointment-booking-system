import test from 'node:test';
import assert from 'node:assert/strict';
import { availabilityRateLimiter, createRateLimiter } from '../src/middleware/rateLimiter.js';

const invoke = (limiter, ip = '192.0.2.10') => {
  const headers = {};
  const req = { ip };
  const res = {
    statusCode: 200,
    body: null,
    set(name, value) { headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let continued = false;
  limiter(req, res, () => { continued = true; });
  return { headers, res, continued };
};

test('rate limiter allows requests up to the configured limit', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2, now: () => 1_000 });
  const first = invoke(limiter);
  const second = invoke(limiter);

  assert.equal(first.continued, true);
  assert.equal(second.continued, true);
  assert.equal(second.headers['RateLimit-Limit'], '2');
  assert.equal(second.headers['RateLimit-Remaining'], '0');
});

test('rate limiter rejects requests above the limit with retry guidance', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 1, now: () => 1_000 });
  invoke(limiter);
  const blocked = invoke(limiter);

  assert.equal(blocked.continued, false);
  assert.equal(blocked.res.statusCode, 429);
  assert.equal(blocked.headers['Retry-After'], '60');
  assert.equal(blocked.res.body.status, 'error');
});

test('rate limiter tracks clients independently', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 1, now: () => 1_000 });

  assert.equal(invoke(limiter, '192.0.2.10').continued, true);
  assert.equal(invoke(limiter, '192.0.2.11').continued, true);
  assert.equal(invoke(limiter, '192.0.2.10').res.statusCode, 429);
});

test('rate limiter starts a new window after expiry', () => {
  let currentTime = 1_000;
  const limiter = createRateLimiter({
    windowMs: 1_000,
    max: 1,
    now: () => currentTime,
  });

  assert.equal(invoke(limiter).continued, true);
  assert.equal(invoke(limiter).res.statusCode, 429);

  currentTime = 2_000;
  assert.equal(invoke(limiter).continued, true);
});

test('rate limiter validates its configuration', () => {
  assert.throws(() => createRateLimiter({ windowMs: 0 }), /windowMs/);
  assert.throws(() => createRateLimiter({ max: 0 }), /max/);
  assert.throws(() => createRateLimiter({ maxKeys: 0 }), /maxKeys/);
});


test('rate limiter evicts the oldest client when the key store reaches its cap', () => {
  const limiter = createRateLimiter({
    windowMs: 60_000,
    max: 1,
    maxKeys: 2,
    now: () => 1_000,
  });

  assert.equal(invoke(limiter, '192.0.2.10').continued, true);
  assert.equal(invoke(limiter, '192.0.2.11').continued, true);
  assert.equal(invoke(limiter, '192.0.2.12').continued, true);

  // The first client was evicted to keep the in-memory store within maxKeys.
  assert.equal(invoke(limiter, '192.0.2.10').continued, true);
  // The most recently added client remains tracked and rate-limited.
  assert.equal(invoke(limiter, '192.0.2.12').res.statusCode, 429);
});

test('rate limiter supports a custom key generator for shared client identities', () => {
  const limiter = createRateLimiter({
    windowMs: 60_000,
    max: 1,
    now: () => 1_000,
    keyGenerator: (req) => req.headers['x-client-id'],
  });

  const invokeWithClientId = (clientId) => {
    const headers = {};
    const req = { headers: { 'x-client-id': clientId } };
    const res = {
      statusCode: 200,
      set(name, value) { headers[name] = value; return this; },
      status(code) { this.statusCode = code; return this; },
      json(body) { this.body = body; return this; },
    };
    let continued = false;
    limiter(req, res, () => { continued = true; });
    return { res, continued };
  };

  assert.equal(invokeWithClientId('customer-1').continued, true);
  assert.equal(invokeWithClientId('customer-2').continued, true);
  assert.equal(invokeWithClientId('customer-1').res.statusCode, 429);
});

test('public availability limiter allows 60 requests per client and blocks the next request', () => {
  const clientIp = '198.51.100.82';
  let last;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    last = invoke(availabilityRateLimiter, clientIp);
    assert.equal(last.continued, true);
  }

  assert.equal(last.headers['RateLimit-Limit'], '60');
  assert.equal(last.headers['RateLimit-Remaining'], '0');

  const blocked = invoke(availabilityRateLimiter, clientIp);
  assert.equal(blocked.continued, false);
  assert.equal(blocked.res.statusCode, 429);
  assert.equal(blocked.headers['Retry-After'] !== undefined, true);
});
