import test from 'node:test';
import assert from 'node:assert/strict';
import User from '../src/models/User.js';
import { requireAdmin } from '../src/middleware/requireAdmin.js';

const invoke = async (user, error = null) => {
  const originalFindById = User.findById;
  let selectedFields = null;
  User.findById = (id) => ({
    select: async (fields) => {
      selectedFields = fields;
      if (error) throw error;
      return user;
    },
  });

  const req = { user: { id: 'user-123' } };
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let continued = false;
  let forwardedError = null;

  try {
    await requireAdmin(req, res, (nextError) => {
      if (nextError) forwardedError = nextError;
      else continued = true;
    });
    return { res, continued, forwardedError, selectedFields };
  } finally {
    User.findById = originalFindById;
  }
};

test('requireAdmin selects the role and allows an administrator', async () => {
  const result = await invoke({ role: 'admin' });
  assert.equal(result.selectedFields, 'role');
  assert.equal(result.continued, true);
  assert.equal(result.res.statusCode, 200);
  assert.equal(result.forwardedError, null);
});

test('requireAdmin rejects a customer account with forbidden response', async () => {
  const result = await invoke({ role: 'customer' });
  assert.equal(result.continued, false);
  assert.equal(result.res.statusCode, 403);
  assert.equal(result.res.body.status, 'error');
  assert.match(result.res.body.message, /Administrator access required/);
});

test('requireAdmin rejects a missing account with forbidden response', async () => {
  const result = await invoke(null);
  assert.equal(result.continued, false);
  assert.equal(result.res.statusCode, 403);
  assert.equal(result.res.body.status, 'error');
});

test('requireAdmin forwards database errors to the error handler', async () => {
  const databaseError = new Error('database unavailable');
  const result = await invoke(null, databaseError);
  assert.equal(result.continued, false);
  assert.equal(result.forwardedError, databaseError);
});
