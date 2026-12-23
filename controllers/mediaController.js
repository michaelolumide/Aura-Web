const fs = require('fs');
const path = require('path');
const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok, created, noContent } = require('../utils/apiResponse');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');

/* POST /api/admin/media/upload — one or more files, field name "files" */
function upload(req, res) {
  const files = req.files || (req.file ? [req.file] : []);
  if (files.length === 0) throw new AppError('No file uploaded.', 400);

  const folder = req.body.folder || 'media';
  const insert = db.prepare(`
    INSERT INTO media (filename, original_name, path, mime_type, size, alt_text, folder)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const records = files.map((file) => {
    const publicPath = `/uploads/${folder}/${file.filename}`;
    const info = insert.run(file.filename, file.originalname, publicPath, file.mimetype, file.size, req.body.alt_text || null, folder);
    return db.prepare('SELECT * FROM media WHERE id = ?').get(info.lastInsertRowid);
  });

  created(res, files.length === 1 ? records[0] : records);
}

/* GET /api/admin/media?folder=products */
function list(req, res) {
  const { folder } = req.query;
  const rows = folder
    ? db.prepare('SELECT * FROM media WHERE folder = ? ORDER BY uploaded_at DESC').all(folder)
    : db.prepare('SELECT * FROM media ORDER BY uploaded_at DESC').all();
  ok(res, rows);
}

function updateAltText(req, res) {
  const info = db.prepare('UPDATE media SET alt_text = ? WHERE id = ?').run(req.body.alt_text || '', req.params.id);
  if (info.changes === 0) throw new AppError('Media item not found.', 404);
  const row = db.prepare('SELECT * FROM media WHERE id = ?').get(req.params.id);
  ok(res, row);
}

function remove(req, res) {
  const row = db.prepare('SELECT * FROM media WHERE id = ?').get(req.params.id);
  if (!row) throw new AppError('Media item not found.', 404);

  const diskPath = path.join(UPLOAD_ROOT, row.folder, row.filename);
  fs.unlink(diskPath, () => {}); // best-effort; DB record is the source of truth

  db.prepare('DELETE FROM media WHERE id = ?').run(req.params.id);
  noContent(res);
}

module.exports = { upload, list, updateAltText, remove };
