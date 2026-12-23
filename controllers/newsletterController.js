const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok, created, noContent } = require('../utils/apiResponse');

function subscribe(req, res) {
  const { email } = req.body;
  if (!email || !email.trim()) throw new AppError('Please provide your email.', 400);

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email.trim())) throw new AppError('Please provide a valid email address.', 400);

  const existing = db.prepare('SELECT id FROM newsletter_subscribers WHERE email = ?').get(email.trim().toLowerCase());
  if (existing) {
    ok(res, { alreadySubscribed: true });
    return;
  }

  const info = db.prepare('INSERT INTO newsletter_subscribers (email) VALUES (?)').run(email.trim().toLowerCase());
  created(res, { id: info.lastInsertRowid });
}

function list(req, res) {
  const rows = db.prepare('SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC').all();
  ok(res, rows);
}

function remove(req, res) {
  const info = db.prepare('DELETE FROM newsletter_subscribers WHERE id = ?').run(req.params.id);
  if (info.changes === 0) throw new AppError('Subscriber not found.', 404);
  noContent(res);
}

function exportCsv(req, res) {
  const rows = db.prepare('SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC').all();
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = ['Email,Subscribed At', ...rows.map((r) => [r.email, r.subscribed_at].map(esc).join(','))];
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="aura-newsletter-subscribers.csv"');
  res.send(lines.join('\n'));
}

module.exports = { subscribe, list, remove, exportCsv };
