const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/apiResponse');

/**
 * Content blocks are a flexible key -> value store used for every piece of
 * free text on the site that isn't a repeatable item (products, team, etc):
 * hero heading/subtext, About Us copy, contact details, footer blurb,
 * WhatsApp numbers, promotional strip text, and so on.
 *
 * Keys are simple dot-namespaced strings, e.g.:
 *   hero.title, hero.subtitle, hero.badge
 *   about.heading, about.body
 *   contact.phone, contact.whatsapp, contact.email, contact.address, contact.map_embed
 *   footer.tagline, footer.copyright
 *   company.founded_year, company.name
 */

/* GET /api/content — public: full key/value map for rendering the site */
function getAllPublic(req, res) {
  const rows = db.prepare('SELECT key, value FROM content_blocks').all();
  const map = {};
  for (const row of rows) map[row.key] = row.value;
  ok(res, map);
}

/* GET /api/admin/content — admin: full rows including timestamps */
function getAllAdmin(req, res) {
  const rows = db.prepare('SELECT * FROM content_blocks ORDER BY key ASC').all();
  ok(res, rows);
}

/* PUT /api/admin/content — bulk upsert: { "hero.title": "...", "about.body": "..." } */
function bulkUpsert(req, res) {
  const entries = Object.entries(req.body || {});
  if (entries.length === 0) throw new AppError('No content provided.', 400);

  const stmt = db.prepare(`
    INSERT INTO content_blocks (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `);

  for (const [key, value] of entries) {
    stmt.run(key, typeof value === 'string' ? value : JSON.stringify(value));
  }

  ok(res, { updated: entries.length });
}

/* DELETE /api/admin/content/:key */
function remove(req, res) {
  const info = db.prepare('DELETE FROM content_blocks WHERE key = ?').run(req.params.key);
  if (info.changes === 0) throw new AppError('Content key not found.', 404);
  res.status(204).send();
}

module.exports = { getAllPublic, getAllAdmin, bulkUpsert, remove };
