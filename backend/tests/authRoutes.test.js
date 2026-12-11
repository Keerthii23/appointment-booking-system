import test from 'node:test';
import assert from 'node:assert/strict';
import authRoutes from '../src/routes/authRoutes.js';
import { loginRateLimiter, registrationRateLimiter } from '../src/middleware/rateLimiter.js';
import { login, register } from '../src/controllers/authController.js';

const postRoutes = authRoutes.stack
  .filter((layer) => layer.route)
  .map((layer) => ({
    path: layer.route.path,
    methods: layer.route.methods,
    handlers: layer.route.stack.map((routeLayer) => routeLayer.handle),
  }));

test('registration and login are POST routes', () => {
  assert.deepEqual(
    postRoutes.map(({ path, methods }) => ({ path, post: methods.post })),
    [
      { path: '/register', post: true },
      { path: '/login', post: true },
    ]
  );
});

test('registration and login use separate rate limiters before their controllers', () => {
  const expectedRoutes = new Map([
    ['/register', { limiter: registrationRateLimiter, controller: register }],
    ['/login', { limiter: loginRateLimiter, controller: login }],
  ]);

  for (const route of postRoutes) {
    const expected = expectedRoutes.get(route.path);
    assert.equal(route.handlers[0], expected.limiter, `${route.path} must apply its own rate limiter first`);
    assert.equal(route.handlers[1], expected.controller);
    assert.equal(route.handlers.length, 2, `${route.path} should not expose an unexpected handler chain`);
  }

  assert.notEqual(registrationRateLimiter, loginRateLimiter);
});

test('registration traffic cannot exhaust the login rate-limit bucket', () => {
  const invoke = (limiter) => {
    const res = {
      statusCode: 200,
      set() { return this; },
      status(code) { this.statusCode = code; return this; },
      json() { return this; },
    };
    let continued = false;
    limiter({ ip: '198.51.100.91' }, res, () => { continued = true; });
    return { res, continued };
  };

  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal(invoke(registrationRateLimiter).continued, true);
  }

  assert.equal(invoke(registrationRateLimiter).res.statusCode, 429);
  assert.equal(invoke(loginRateLimiter).continued, true);
});
