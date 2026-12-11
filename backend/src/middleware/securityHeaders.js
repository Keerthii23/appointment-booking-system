/**
 * Adds conservative browser security headers to API responses.
 * A Content Security Policy is intentionally left to the frontend host,
 * which serves the application's HTML and static assets.
 */
export const securityHeaders = (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  // API responses contain account data and live availability; do not cache them.
  res.setHeader('Cache-Control', 'no-store');
  next();
};
