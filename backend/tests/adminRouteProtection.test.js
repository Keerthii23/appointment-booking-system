import test from 'node:test';
import assert from 'node:assert/strict';
import adminRoutes from '../src/routes/adminRoutes.js';
import { requireAuth } from '../src/middleware/requireAuth.js';
import { requireAdmin } from '../src/middleware/requireAdmin.js';
import {
  getAppointmentSummary,
  listAllAppointments,
  updateAppointmentStatus,
} from '../src/controllers/adminController.js';

const middleware = adminRoutes.stack
  .filter((layer) => !layer.route)
  .map((layer) => layer.handle);

const routes = adminRoutes.stack
  .filter((layer) => layer.route)
  .map((layer) => ({
    path: layer.route.path,
    methods: layer.route.methods,
    handlers: layer.route.stack.map((routeLayer) => routeLayer.handle),
  }));

test('admin router applies authentication and admin authorization before every endpoint', () => {
  assert.deepEqual(middleware, [requireAuth, requireAdmin]);
  assert.deepEqual(
    routes.map(({ path, methods }) => ({ path, get: methods.get, patch: methods.patch })),
    [
      { path: '/appointments/summary', get: true, patch: undefined },
      { path: '/appointments', get: true, patch: undefined },
      { path: '/appointments/:id/status', get: undefined, patch: true },
    ]
  );
});

test('admin endpoints expose only their intended controller handlers', () => {
  const expectedControllers = new Map([
    ['/appointments/summary', getAppointmentSummary],
    ['/appointments', listAllAppointments],
    ['/appointments/:id/status', updateAppointmentStatus],
  ]);

  for (const route of routes) {
    assert.deepEqual(route.handlers, [expectedControllers.get(route.path)]);
  }
});
