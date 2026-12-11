import test from 'node:test';
import assert from 'node:assert/strict';
import appointmentRoutes from '../src/routes/appointmentRoutes.js';
import { availabilityRateLimiter } from '../src/middleware/rateLimiter.js';
import { requireAuth } from '../src/middleware/requireAuth.js';
import { getAppointmentAvailability } from '../src/controllers/appointmentController.js';

const availabilityRoute = appointmentRoutes.stack.find(
  (layer) => layer.route?.path === '/availability'
);

test('public availability route applies rate limiting before its controller', () => {
  assert.ok(availabilityRoute, 'expected a public availability route');
  assert.equal(availabilityRoute.route.methods.get, true);
  assert.deepEqual(
    availabilityRoute.route.stack.map((layer) => layer.handle),
    [availabilityRateLimiter, getAppointmentAvailability]
  );
});

test('public availability route remains outside the authenticated appointment routes', () => {
  const authMiddleware = appointmentRoutes.stack.find((layer) => !layer.route);
  assert.ok(authMiddleware, 'expected authentication middleware for private appointment routes');
  assert.equal(authMiddleware.handle, requireAuth);
  assert.ok(
    appointmentRoutes.stack.indexOf(availabilityRoute) <
      appointmentRoutes.stack.indexOf(authMiddleware),
    'public availability must be registered before authentication middleware'
  );
});

test('all customer appointment routes are registered after authentication middleware', () => {
  const authIndex = appointmentRoutes.stack.findIndex((layer) => !layer.route);
  const privateRoutes = appointmentRoutes.stack.filter(
    (layer) => layer.route && layer.route.path !== '/availability'
  );

  assert.ok(authIndex >= 0);
  assert.ok(privateRoutes.length > 0);
  for (const route of privateRoutes) {
    assert.ok(appointmentRoutes.stack.indexOf(route) > authIndex);
  }
});
