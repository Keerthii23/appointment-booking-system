import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

const decodeBase64Url = (value) => Buffer.from(value, 'base64url');

export const requireAuth = (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token || !env.jwtSecret) {
    return res.status(401).json({ status: 'error', message: 'Authentication required.' });
  }

  try {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Invalid token');

    const [header, payload, signature] = parts;
    const expected = createHmac('sha256', env.jwtSecret)
      .update(`${header}.${payload}`)
      .digest();
    const actual = decodeBase64Url(signature);

    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new Error('Invalid signature');
    }

    const claims = JSON.parse(decodeBase64Url(payload).toString('utf8'));
    if (claims.exp <= Math.floor(Date.now() / 1000) || !claims.sub) {
      throw new Error('Expired token');
    }

    req.user = { id: claims.sub };
    return next();
  } catch {
    return res.status(401).json({ status: 'error', message: 'Invalid or expired authentication token.' });
  }
};
