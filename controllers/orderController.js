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

/* POST /api/orders — public checkout submission from the cart sidebar */
function submit(req, res) {
  const { customer_name, email, phone, address, city, items, notes } = req.body;

  if (!customer_name || !customer_name.trim()) throw new AppError('Please provide your name.', 400);
  if (!email || !email.trim()) throw new AppError('Please provide your email.', 400);
  if (!Array.isArray(items) || items.length === 0) throw new AppError('Your cart is empty.', 400);

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email.trim())) throw new AppError('Please provide a valid email address.', 400);

  // Recompute the total server-side from real product prices — never trust
  // a client-supplied total, since that would let anyone edit their own price.
  const ids = items.map((i) => i.id);
  const placeholders = ids.map(() => '?').join(',');
  const dbProducts = ids.length
    ? db.prepare(`SELECT id, name, price FROM products WHERE id IN (${placeholders})`).all(...ids)
    : [];
  const priceById = Object.fromEntries(dbProducts.map((p) => [p.id, p]));

  let subtotal = 0;
  const verifiedItems = items.map((item) => {
    const real = priceById[item.id];
    const price = real ? real.price : Number(item.price) || 0;
    const name = real ? real.name : item.name || 'Item';
    const qty = Math.max(1, Number(item.qty) || 1);
    subtotal += price * qty;
    return { id: item.id, name, price, qty };
  });

  const info = db
    .prepare(`
      INSERT INTO orders (customer_name, email, phone, address, city, items, subtotal, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `)
    .run(customer_name.trim(), email.trim(), phone || null, address || null, city || null, JSON.stringify(verifiedItems), subtotal, notes || null);

  created(res, { id: info.lastInsertRowid, subtotal });
}

/* GET /api/admin/orders?status=pending */
function list(req, res) {
  const { status } = req.query;
  let sql = 'SELECT * FROM orders WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  sql += ' ORDER BY created_at DESC';
  const rows = db.prepare(sql).all(...params).map((r) => ({ ...r, items: safeParseArray(r.items) }));
  const pendingCount = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'pending'").get().c;
  ok(res, rows, { pendingCount });
}

function setStatus(req, res) {
  const { status } = req.body;
  if (!['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(status)) {
    throw new AppError('Invalid status.', 400);
  }
  const info = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  if (info.changes === 0) throw new AppError('Order not found.', 404);
  ok(res, { id: Number(req.params.id), status });
}

function remove(req, res) {
  const info = db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  if (info.changes === 0) throw new AppError('Order not found.', 404);
  noContent(res);
}

function exportCsv(req, res) {
  const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  const header = ['ID', 'Customer', 'Email', 'Phone', 'Address', 'Items', 'Subtotal', 'Status', 'Date'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [header.join(',')];
  for (const r of rows) {
    const itemsSummary = safeParseArray(r.items).map((i) => `${i.qty}x ${i.name}`).join('; ');
    lines.push([r.id, r.customer_name, r.email, r.phone, r.address, itemsSummary, r.subtotal, r.status, r.created_at].map(esc).join(','));
  }
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="aura-orders.csv"');
  res.send(lines.join('\n'));
}

module.exports = { submit, list, setStatus, remove, exportCsv };
