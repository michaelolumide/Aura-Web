const bcrypt = require('bcryptjs');
const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/apiResponse');
const { signToken } = require('../utils/jwt');
const { issueCsrfToken } = require('../middleware/csrf');

const COOKIE_NAME = 'aura_token';
const isProd = process.env.NODE_ENV === 'production';

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 8 * 60 * 60 * 1000, // 8 hours
    path: '/',
  });
}

async function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    throw new AppError('Username and password are required.', 400);
  }

  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username.trim());

  // Constant-ish response regardless of which check fails, to avoid
  // leaking whether a username exists.
  const invalidCreds = () => new AppError('Invalid username or password.', 401);

  if (!admin) throw invalidCreds();

  const matches = await bcrypt.compare(password, admin.password_hash);
  if (!matches) throw invalidCreds();

  db.prepare("UPDATE admins SET last_login = datetime('now') WHERE id = ?").run(admin.id);

  const token = signToken({ sub: admin.id, username: admin.username });
  setAuthCookie(res, token);
  issueCsrfToken(req, res);

  ok(res, {
    admin: { id: admin.id, username: admin.username, name: admin.name, email: admin.email, avatar: admin.avatar },
  });
}

function logout(req, res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.clearCookie('aura_csrf', { path: '/' });
  ok(res, { loggedOut: true });
}

function me(req, res) {
  // req.admin is populated by the requireAuth middleware
  const csrfToken = issueCsrfToken(req, res);
  ok(res, { admin: req.admin, csrfToken });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new AppError('Current and new password are required.', 400);
  }
  if (newPassword.length < 10) {
    throw new AppError('New password must be at least 10 characters long.', 400);
  }

  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.admin.id);
  const matches = await bcrypt.compare(currentPassword, admin.password_hash);
  if (!matches) throw new AppError('Current password is incorrect.', 401);

  const hash = await bcrypt.hash(newPassword, 12);
  db.prepare("UPDATE admins SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hash, admin.id);

  ok(res, { changed: true });
}

async function updateProfile(req, res) {
  const { name, email, avatar } = req.body;
  const fields = [];
  const values = [];
  if (name !== undefined) { fields.push('name = ?'); values.push(name); }
  if (email !== undefined) { fields.push('email = ?'); values.push(email); }
  if (avatar !== undefined) { fields.push('avatar = ?'); values.push(avatar); }

  if (fields.length === 0) throw new AppError('No fields to update.', 400);

  values.push(req.admin.id);
  db.prepare(`UPDATE admins SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`).run(...values);

  const admin = db.prepare('SELECT id, username, name, email, avatar FROM admins WHERE id = ?').get(req.admin.id);
  ok(res, { admin });
}

module.exports = { login, logout, me, changePassword, updateProfile };
