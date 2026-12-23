const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/apiResponse');

function getAllPublic(req, res) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const row of rows) map[row.key] = row.value;
  ok(res, map);
}

function getAllAdmin(req, res) {
  const rows = db.prepare('SELECT * FROM settings ORDER BY key ASC').all();
  ok(res, rows);
}

function bulkUpsert(req, res) {
  const entries = Object.entries(req.body || {});
  if (entries.length === 0) throw new AppError('No settings provided.', 400);

  const stmt = db.prepare(`
    INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `);

  for (const [key, value] of entries) {
    stmt.run(key, typeof value === 'string' ? value : JSON.stringify(value));
  }

  ok(res, { updated: entries.length });
}

module.exports = { getAllPublic, getAllAdmin, bulkUpsert };
