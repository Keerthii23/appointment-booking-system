import test from 'node:test';
import assert from 'node:assert/strict';
import { clearSession, expireSession, getSession, saveSession, subscribeToSessionExpiration } from '../src/services/session.js';

const createStorage = () => {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
  };
};

const withBrowserStorage = (sessionStorage, localStorage, callback) => {
  const previous = {
    sessionStorage: Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage'),
    localStorage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'),
  };
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: sessionStorage });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: localStorage });
  try {
    callback();
  } finally {
    for (const [name, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
};

test('saveSession uses session storage when remember me is disabled', () => {
  const sessionStorage = createStorage();
  const localStorage = createStorage();
  const session = { token: 'session-token' };

  withBrowserStorage(sessionStorage, localStorage, () => {
    saveSession(session);
    assert.deepEqual(getSession(), session);
    assert.equal(sessionStorage.getItem('appointment-booking-session'), JSON.stringify(session));
    assert.equal(localStorage.getItem('appointment-booking-session'), null);
  });
});

test('saveSession uses local storage when remember me is enabled', () => {
  const sessionStorage = createStorage();
  const localStorage = createStorage();
  const session = { token: 'persistent-token' };

  withBrowserStorage(sessionStorage, localStorage, () => {
    saveSession(session, true);
    assert.deepEqual(getSession(), session);
    assert.equal(localStorage.getItem('appointment-booking-session'), JSON.stringify(session));
    assert.equal(sessionStorage.getItem('appointment-booking-session'), null);
  });
});

test('getSession falls back to persistent storage when session storage is empty', () => {
  const sessionStorage = createStorage();
  const localStorage = createStorage();
  const session = { token: 'persistent-token' };
  localStorage.setItem('appointment-booking-session', JSON.stringify(session));

  withBrowserStorage(sessionStorage, localStorage, () => {
    assert.deepEqual(getSession(), session);
  });
});

test('clearSession removes the session from both browser storage locations', () => {
  const sessionStorage = createStorage();
  const localStorage = createStorage();
  sessionStorage.setItem('appointment-booking-session', 'session');
  localStorage.setItem('appointment-booking-session', 'persistent');

  withBrowserStorage(sessionStorage, localStorage, () => {
    clearSession();
    assert.equal(sessionStorage.getItem('appointment-booking-session'), null);
    assert.equal(localStorage.getItem('appointment-booking-session'), null);
  });
});

test('expiring an authenticated session clears both storages and notifies subscribers', () => {
  const sessionStorage = createStorage();
  const localStorage = createStorage();
  let notifications = 0;

  withBrowserStorage(sessionStorage, localStorage, () => {
    saveSession({ token: 'expired-token' }, true);
    const unsubscribe = subscribeToSessionExpiration(() => { notifications += 1; });
    expireSession();

    assert.equal(getSession(), null);
    assert.equal(sessionStorage.getItem('appointment-booking-session'), null);
    assert.equal(localStorage.getItem('appointment-booking-session'), null);
    assert.equal(notifications, 1);

    unsubscribe();
    expireSession();
    assert.equal(notifications, 1);
  });
});

test('session expiration ignores non-function subscribers', () => {
  assert.doesNotThrow(() => subscribeToSessionExpiration(null));
});
