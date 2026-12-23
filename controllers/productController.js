const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok, created, noContent } = require('../utils/apiResponse');

function safeParseArray(json) {
  try {
    const parsed = JSON.parse(json || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Shapes a DB row to match the exact object shape the frontend's PRODUCTS array used. */
function toPublicShape(row) {
  return {
    id: row.id,
    name: row.name,
    cat: row.category_slug,
    price: row.price,
    oldPrice: row.old_price,
    badge: row.badge || '',
    rating: row.rating,
    img: row.image,
    images: safeParseArray(row.images),
    sizes: safeParseArray(row.sizes),
    colors: safeParseArray(row.colors),
    description: row.description,
    stock: row.stock,
    featured: !!row.featured,
  };
}

/* GET /api/products — public: active only */
function listPublic(req, res) {
  const { cat, featured } = req.query;
  let sql = 'SELECT * FROM products WHERE active = 1';
  const params = [];
  if (cat && cat !== 'all') {
    sql += ' AND category_slug = ?';
    params.push(cat);
  }
  if (featured === 'true') sql += ' AND featured = 1';
  sql += ' ORDER BY sort_order ASC, id ASC';
  const rows = db.prepare(sql).all(...params);
  ok(res, rows.map(toPublicShape));
}

/* GET /api/admin/products — admin: everything, with search */
function listAdmin(req, res) {
  const { search } = req.query;
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (search) {
    sql += ' AND (name LIKE ? OR description LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term);
  }
  sql += ' ORDER BY sort_order ASC, id DESC';
  const rows = db.prepare(sql).all(...params);
  ok(res, rows);
}

function getOne(req, res) {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!row) throw new AppError('Product not found.', 404);
  ok(res, row);
}

const WRITABLE_FIELDS = [
  'category_id', 'category_slug', 'name', 'description', 'price', 'old_price',
  'badge', 'rating', 'image', 'images', 'sizes', 'colors', 'stock', 'featured', 'active', 'sort_order',
];

function normalize(body) {
  const out = {};
  for (const f of WRITABLE_FIELDS) {
    if (body[f] === undefined) continue;
    if (['featured', 'active'].includes(f)) out[f] = body[f] ? 1 : 0;
    else if (['images', 'sizes', 'colors'].includes(f) && Array.isArray(body[f])) out[f] = JSON.stringify(body[f]);
    else out[f] = body[f];
  }
  return out;
}

function create(req, res) {
  const data = normalize(req.body);
  if (!data.name || data.price === undefined) throw new AppError('Product name and price are required.', 400);
  const cols = Object.keys(data);
  const info = db
    .prepare(`INSERT INTO products (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
    .run(...cols.map((c) => data[c]));
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid);
  created(res, row);
}

function update(req, res) {
  const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!existing) throw new AppError('Product not found.', 404);
  const data = normalize(req.body);
  const cols = Object.keys(data);
  if (cols.length === 0) throw new AppError('No valid fields provided.', 400);
  db.prepare(`UPDATE products SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`)
    .run(...cols.map((c) => data[c]), req.params.id);
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  ok(res, row);
}

function remove(req, res) {
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  if (info.changes === 0) throw new AppError('Product not found.', 404);
  noContent(res);
}

module.exports = { listPublic, listAdmin, getOne, create, update, remove };
