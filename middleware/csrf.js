/**
 * =============================================================================
 * CSRF PROTECTION — Double-Submit Cookie Pattern
 * -----------------------------------------------------------------------------
 * The JWT session cookie is httpOnly + SameSite=Lax/Strict, which already
 * blocks the classic CSRF attack in modern browsers. This adds a second,
 * defense-in-depth layer: a random token is issued in a *readable* cookie,
 * and the admin dashboard's JS must echo it back in the `x-csrf-token`
 * header on every state-changing request. A cross-site attacker cannot
 * read the cookie (browsers block cross-origin cookie reads), so it cannot
 * forge a matching header.
 * =============================================================================
 */

const crypto = require('crypto');

const CSRF_COOKIE = 'aura_csrf';

function issueCsrfToken(req, res) {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  return token;
}

function verifyCsrfToken(req, res, next) {
  // Only state-changing methods need protection.
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const cookieToken = req.cookies && req.cookies[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or missing security token. Please refresh the page and try again.',
    });
  }

  next();
}

module.exports = { issueCsrfToken, verifyCsrfToken, CSRF_COOKIE };
