const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok, created, noContent } = require('../utils/apiResponse');

function submit(req, res) {
  const { name, email, subject, message } = req.body;
  if (!name || !name.trim()) throw new AppError('Please provide your name.', 400);
  if (!message || !message.trim()) throw new AppError('Please include a message.', 400);

  const info = db
    .prepare(`INSERT INTO messages (name, email, subject, message, status) VALUES (?, ?, ?, ?, 'unread')`)
    .run(name.trim(), email || null, subject || 'General Enquiry', message.trim());
  created(res, { id: info.lastInsertRowid });
}

function list(req, res) {
  const { status, search } = req.query;
  let sql = 'SELECT * FROM messages WHERE 1=1';
  const params = [];
  if (status && ['read', 'unread'].includes(status)) { sql += ' AND status = ?'; params.push(status); }
  if (search) {
    sql += ' AND (name LIKE ? OR email LIKE ? OR message LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }
  sql += ' ORDER BY created_at DESC';
  const rows = db.prepare(sql).all(...params);
  const unreadCount = db.prepare("SELECT COUNT(*) AS c FROM messages WHERE status = 'unread'").get().c;
  ok(res, rows, { unreadCount });
}

function setStatus(req, res) {
  const { status } = req.body;
  if (!['read', 'unread'].includes(status)) throw new AppError('Status must be "read" or "unread".', 400);
  const info = db.prepare('UPDATE messages SET status = ? WHERE id = ?').run(status, req.params.id);
  if (info.changes === 0) throw new AppError('Message not found.', 404);
  ok(res, { id: Number(req.params.id), status });
}

function remove(req, res) {
  const info = db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);
  if (info.changes === 0) throw new AppError('Message not found.', 404);
  noContent(res);
}

module.exports = { submit, list, setStatus, remove };
