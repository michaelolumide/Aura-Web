const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/apiResponse');

function getAll(req, res) {
  const rows = db.prepare('SELECT * FROM seo_meta ORDER BY page_key ASC').all();
  ok(res, rows);
}

function getOne(req, res) {
  const row = db.prepare('SELECT * FROM seo_meta WHERE page_key = ?').get(req.params.pageKey);
  if (!row) throw new AppError('SEO entry not found.', 404);
  ok(res, row);
}

function upsert(req, res) {
  const { title, description, keywords } = req.body;
  const pageKey = req.params.pageKey;
  if (!pageKey) throw new AppError('Page key is required.', 400);

  db.prepare(`
    INSERT INTO seo_meta (page_key, title, description, keywords) VALUES (?, ?, ?, ?)
    ON CONFLICT(page_key) DO UPDATE SET title = excluded.title, description = excluded.description, keywords = excluded.keywords
  `).run(pageKey, title || null, description || null, keywords || null);

  const row = db.prepare('SELECT * FROM seo_meta WHERE page_key = ?').get(pageKey);
  ok(res, row);
}

function remove(req, res) {
  const info = db.prepare('DELETE FROM seo_meta WHERE page_key = ?').run(req.params.pageKey);
  if (info.changes === 0) throw new AppError('SEO entry not found.', 404);
  res.status(204).send();
}

module.exports = { getAll, getOne, upsert, remove };
