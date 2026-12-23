const db = require('../config/database');
const AppError = require('./AppError');
const { ok, created, noContent } = require('./apiResponse');

/**
 * Builds a standard set of CRUD handlers (list, getOne, create, update,
 * remove, reorder) for a simple single-table resource. Entity-specific
 * controllers (products, messages, etc.) implement their own logic instead
 * of using this factory when they need anything more nuanced.
 *
 * @param {Object} opts
 * @param {string} opts.table          - table name
 * @param {string[]} opts.fields       - writable column names (whitelist)
 * @param {string} [opts.orderBy]      - default ORDER BY clause
 * @param {string} [opts.publicWhere]  - extra WHERE clause for public (non-admin) reads, e.g. 'active = 1'
 */
function crudFactory({ table, fields, orderBy = 'sort_order ASC, id ASC', publicWhere }) {
  function list({ publicOnly = false } = {}) {
    return (req, res) => {
      const where = publicOnly && publicWhere ? `WHERE ${publicWhere}` : '';
      const rows = db.prepare(`SELECT * FROM ${table} ${where} ORDER BY ${orderBy}`).all();
      ok(res, rows);
    };
  }

  function getOne(req, res) {
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
    if (!row) throw new AppError('Item not found.', 404);
    ok(res, row);
  }

  function create(req, res) {
    const cols = fields.filter((f) => req.body[f] !== undefined);
    if (cols.length === 0) throw new AppError('No valid fields provided.', 400);

    const placeholders = cols.map(() => '?').join(', ');
    const values = cols.map((f) => normalizeValue(req.body[f]));

    const info = db
      .prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`)
      .run(...values);

    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(info.lastInsertRowid);
    created(res, row);
  }

  function update(req, res) {
    const existing = db.prepare(`SELECT id FROM ${table} WHERE id = ?`).get(req.params.id);
    if (!existing) throw new AppError('Item not found.', 404);

    const cols = fields.filter((f) => req.body[f] !== undefined);
    if (cols.length === 0) throw new AppError('No valid fields provided.', 400);

    const setClause = cols.map((f) => `${f} = ?`).join(', ');
    const values = cols.map((f) => normalizeValue(req.body[f]));

    db.prepare(`UPDATE ${table} SET ${setClause}${hasUpdatedAt(table) ? ", updated_at = datetime('now')" : ''} WHERE id = ?`)
      .run(...values, req.params.id);

    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
    ok(res, row);
  }

  function remove(req, res) {
    const info = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
    if (info.changes === 0) throw new AppError('Item not found.', 404);
    noContent(res);
  }

  function reorder(req, res) {
    const { order } = req.body; // array of { id, sort_order }
    if (!Array.isArray(order)) throw new AppError('Expected an "order" array.', 400);

    const stmt = db.prepare(`UPDATE ${table} SET sort_order = ? WHERE id = ?`);
    const tx = db.exec ? null : null; // node:sqlite doesn't need explicit tx wrapper for small batches
    for (const item of order) {
      stmt.run(item.sort_order, item.id);
    }
    ok(res, { updated: order.length });
  }

  return { list, getOne, create, update, remove, reorder };
}

function normalizeValue(value) {
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value && typeof value === 'object') return JSON.stringify(value);
  if (value === undefined) return null;
  return value;
}

const TABLES_WITH_UPDATED_AT = new Set(['products', 'services', 'categories']);
function hasUpdatedAt(table) {
  return TABLES_WITH_UPDATED_AT.has(table);
}

module.exports = crudFactory;
