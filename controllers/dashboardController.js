const db = require('../config/database');
const { ok } = require('../utils/apiResponse');

function overview(req, res) {
  const count = (table, where = '') => db.prepare(`SELECT COUNT(*) AS c FROM ${table} ${where}`).get().c;
  const sum = (table, col, where = '') => db.prepare(`SELECT COALESCE(SUM(${col}),0) AS s FROM ${table} ${where}`).get().s;

  const stats = {
    products: count('products', 'WHERE active = 1'),
    pendingOrders: count('orders', "WHERE status = 'pending'"),
    totalOrders: count('orders'),
    revenue: sum('orders', 'subtotal', "WHERE status != 'cancelled'"),
    unreadMessages: count('messages', "WHERE status = 'unread'"),
    newsletterSubscribers: count('newsletter_subscribers'),
    testimonials: count('testimonials', 'WHERE active = 1'),
    lookbookItems: count('lookbook_items', 'WHERE active = 1'),
  };

  const recentOrders = db.prepare('SELECT id, customer_name, subtotal, status, created_at FROM orders ORDER BY created_at DESC LIMIT 5').all();
  const recentMessages = db.prepare('SELECT id, name, subject, status, created_at FROM messages ORDER BY created_at DESC LIMIT 5').all();
  const lowStock = db.prepare('SELECT id, name, stock FROM products WHERE active = 1 AND stock <= 10 ORDER BY stock ASC LIMIT 5').all();

  ok(res, { stats, recentOrders, recentMessages, lowStock });
}

module.exports = { overview };
