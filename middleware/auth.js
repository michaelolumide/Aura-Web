const { verifyToken } = require('../utils/jwt');
const AppError = require('../utils/AppError');
const db = require('../config/database');

/**
 * Protects admin routes. Reads the JWT from the httpOnly cookie (preferred,
 * safe from XSS token theft) or, as a fallback, from the Authorization
 * header (useful for non-browser API clients).
 */
function requireAuth(req, res, next) {
  try {
    const cookieToken = req.cookies && req.cookies.aura_token;
    const header = req.headers.authorization;
    const headerToken = header && header.startsWith('Bearer ') ? header.slice(7) : null;
    const token = cookieToken || headerToken;

    if (!token) {
      throw new AppError('You must be logged in to access this resource.', 401);
    }

    const payload = verifyToken(token);

    const admin = db
      .prepare('SELECT id, username, name, email, avatar FROM admins WHERE id = ?')
      .get(payload.sub);

    if (!admin) {
      throw new AppError('Account no longer exists.', 401);
    }

    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireAuth };
