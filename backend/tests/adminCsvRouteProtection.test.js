import test from 'node:test';
import assert from 'node:assert/strict';
import adminRoutes from '../src/routes/adminRoutes.js';
import { requireAuth } from '../src/middleware/requireAuth.js';
import { requireAdmin } from '../src/middleware/requireAdmin.js';
import { exportAdminAppointments } from '../src/controllers/adminController.js';

test('CSV export is protected by authentication and admin authorization', () => {
  const middleware = adminRoutes.stack
    .filter((layer) => !layer.route)
    .map((layer) => layer.handle);

  assert.deepEqual(middleware, [requireAuth, requireAdmin]);

  const route = adminRoutes.stack.find(
    (layer) => layer.route?.path === '/appointments/export.csv'
  );

  assert.ok(route);
  assert.equal(route.route.methods.get, true);
  assert.deepEqual(
    route.route.stack.map((layer) => layer.handle),
    [exportAdminAppointments]
  );
});
