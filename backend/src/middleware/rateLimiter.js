const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_MAX_REQUESTS = 10;
const DEFAULT_MAX_KEYS = 10_000;

export const createRateLimiter = ({
  windowMs = DEFAULT_WINDOW_MS,
  max = DEFAULT_MAX_REQUESTS,
  maxKeys = DEFAULT_MAX_KEYS,
  keyGenerator = (req) => req.ip || req.socket?.remoteAddress || 'unknown',
  now = Date.now,
} = {}) => {
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new TypeError('windowMs must be a positive number.');
  }
  if (!Number.isInteger(max) || max <= 0) {
    throw new TypeError('max must be a positive integer.');
  }
  if (!Number.isInteger(maxKeys) || maxKeys <= 0) {
    throw new TypeError('maxKeys must be a positive integer.');
  }

  const clients = new Map();

  return (req, res, next) => {
    const currentTime = now();

    // Expired entries are removed on incoming traffic so the store stays bounded
    // without keeping a timer alive or preventing the process from exiting.
    for (const [key, entry] of clients) {
      if (entry.resetAt <= currentTime) clients.delete(key);
    }

    const key = String(keyGenerator(req));
    let entry = clients.get(key);

    if (!entry) {
      if (clients.size >= maxKeys) {
        const oldestKey = clients.keys().next().value;
        if (oldestKey !== undefined) clients.delete(oldestKey);
      }
      entry = { count: 0, resetAt: currentTime + windowMs };
      clients.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, max - entry.count);
    const secondsUntilReset = Math.max(1, Math.ceil((entry.resetAt - currentTime) / 1000));

    res.set('RateLimit-Limit', String(max));
    res.set('RateLimit-Remaining', String(remaining));
    res.set('RateLimit-Reset', String(secondsUntilReset));

    if (entry.count > max) {
      res.set('Retry-After', String(secondsUntilReset));
      return res.status(429).json({
        status: 'error',
        message: 'Too many requests. Please try again later.',
      });
    }

    return next();
  };
};

// Keep registration and login buckets independent so one flow cannot exhaust the other's quota.
// These in-memory stores suit a single instance; use Redis before scaling to multiple instances.
export const registrationRateLimiter = createRateLimiter();
export const loginRateLimiter = createRateLimiter();

// Public availability lookups hit MongoDB, so keep anonymous schedule scans bounded.
export const availabilityRateLimiter = createRateLimiter({ max: 60 });
