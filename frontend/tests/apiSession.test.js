import test from 'node:test';
import assert from 'node:assert/strict';
import { getAppointmentAvailability, getAppointmentsPage } from '../src/services/api.js';
import { getSession, saveSession, subscribeToSessionExpiration } from '../src/services/session.js';

const createStorage = () => {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
  };
};

const withGlobals = async (values, callback) => {
  const previous = Object.fromEntries(Object.keys(values).map((key) => [
    key,
    Object.getOwnPropertyDescriptor(globalThis, key),
  ]));
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  try {
    await callback();
  } finally {
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
};

const response = (status, message) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => ({ message }),
});

test('authenticated 401 responses clear the session and notify the app', async () => {
  const sessionStorage = createStorage();
  const localStorage = createStorage();
  let expiredNotifications = 0;

  await withGlobals({
    sessionStorage,
    localStorage,
    fetch: async () => response(401, 'Invalid or expired authentication token.'),
  }, async () => {
    saveSession({ token: 'expired-token' });
    const unsubscribe = subscribeToSessionExpiration(() => { expiredNotifications += 1; });

    await assert.rejects(getAppointmentsPage(), /Invalid or expired authentication token/);
    assert.equal(getSession(), null);
    assert.equal(expiredNotifications, 1);
    unsubscribe();
  });
});

test('non-authentication failures do not expire the signed-in session', async () => {
  const sessionStorage = createStorage();
  const localStorage = createStorage();

  await withGlobals({
    sessionStorage,
    localStorage,
    fetch: async () => response(403, 'Forbidden.'),
  }, async () => {
    const session = { token: 'still-valid-token' };
    saveSession(session);
    await assert.rejects(getAppointmentsPage(), /Forbidden/);
    assert.deepEqual(getSession(), session);
  });
});

test('public availability 401 responses do not clear an unrelated signed-in session', async () => {
  const sessionStorage = createStorage();
  const localStorage = createStorage();

  await withGlobals({
    sessionStorage,
    localStorage,
    fetch: async () => response(401, 'Unauthorized.'),
  }, async () => {
    const session = { token: 'still-valid-token' };
    saveSession(session);
    await assert.rejects(getAppointmentAvailability('general-health-checkup', '2099-12-21'), /Unauthorized/);
    assert.deepEqual(getSession(), session);
  });
});
