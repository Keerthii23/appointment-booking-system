import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

const decodeBase64Url = (value) => Buffer.from(value, 'base64url');
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;
const MAX_CLOCK_SKEW_SECONDS = 60;

const unauthorized = (res) => res.status(401).json({
  status: 'error',
  message: 'Invalid or expired authentication token.',
});

export const requireAuth = (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const [scheme, token, extra] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token || extra || !env.jwtSecret) {
    return res.status(401).json({ status: 'error', message: 'Authentication required.' });
  }

  try {
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some((part) => !BASE64URL_PATTERN.test(part))) {
      throw new Error('Malformed token');
    }

    const [encodedHeader, encodedPayload, signature] = parts;
    const header = JSON.parse(decodeBase64Url(encodedHeader).toString('utf8'));
    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      throw new Error('Unsupported token header');
    }

    const expected = createHmac('sha256', env.jwtSecret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest();
    const actual = decodeBase64Url(signature);

    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new Error('Invalid signature');
    }

    const claims = JSON.parse(decodeBase64Url(encodedPayload).toString('utf8'));
    const now = Math.floor(Date.now() / 1000);
    const validSubject = typeof claims.sub === 'string' && claims.sub.trim().length > 0;
    const validIssuedAt = Number.isSafeInteger(claims.iat) &&
      claims.iat > 0 && claims.iat <= now + MAX_CLOCK_SKEW_SECONDS;
    const validExpiry = Number.isSafeInteger(claims.exp) &&
      claims.exp > now && claims.exp > claims.iat;

    if (!validSubject || !validIssuedAt || !validExpiry) {
      throw new Error('Invalid token claims');
    }

    req.user = { id: claims.sub };
    return next();
  } catch {
    return unauthorized(res);
  }
};
