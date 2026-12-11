const SESSION_KEY = 'appointment-booking-session';

const getStorage = (name) => {
  try {
    return globalThis[name] || null;
  } catch {
    return null;
  }
};

export const getSession = () => {
  for (const storage of [getStorage('sessionStorage'), getStorage('localStorage')]) {
    if (!storage) continue;
    try {
      const value = storage.getItem(SESSION_KEY);
      if (!value) continue;
      return JSON.parse(value);
    } catch {
      // Continue to the other storage if this one is unavailable or corrupted.
    }
  }
  return null;
};

export const saveSession = (session, rememberMe = false) => {
  const preferred = rememberMe ? getStorage('localStorage') : getStorage('sessionStorage');
  const fallback = rememberMe ? getStorage('sessionStorage') : getStorage('localStorage');
  for (const storage of [preferred, fallback]) {
    if (!storage) continue;
    try {
      storage.setItem(SESSION_KEY, JSON.stringify(session));
      const otherStorage = storage === preferred ? fallback : preferred;
      otherStorage?.removeItem(SESSION_KEY);
      return;
    } catch {
      // Try the alternate browser storage when the preferred one is blocked or full.
    }
  }
};

export const clearSession = () => {
  for (const storage of [getStorage('sessionStorage'), getStorage('localStorage')]) {
    try {
      storage?.removeItem(SESSION_KEY);
    } catch {
      // Clearing one storage must not prevent clearing the other.
    }
  }
};

const expirationListeners = new Set();

export const subscribeToSessionExpiration = (listener) => {
  if (typeof listener !== 'function') return () => {};
  expirationListeners.add(listener);
  return () => expirationListeners.delete(listener);
};

export const expireSession = () => {
  clearSession();
  for (const listener of [...expirationListeners]) {
    try {
      listener();
    } catch {
      // A UI listener must not prevent other listeners or the failed request from completing.
    }
  }
};
