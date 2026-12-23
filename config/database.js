/**
 * =============================================================================
 * DATABASE CONFIGURATION
 * Uses Node's built-in `node:sqlite` module (stable in Node 22.5+, no native
 * compilation / no external database server required).
 * =============================================================================
 */

const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const DB_DIR = path.join(__dirname, '..', 'database');
const DB_PATH = process.env.DB_PATH || path.join(DB_DIR, 'aura.db');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name          TEXT DEFAULT 'Administrator',
      email         TEXT,
      avatar        TEXT,
      last_login    TEXT,
      created_at    TEXT DEFAULT (datetime('now')),
      updated_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      slug       TEXT UNIQUE NOT NULL, -- 'women' | 'men' | 'accessories'
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id   INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      category_slug TEXT NOT NULL DEFAULT 'women',
      name          TEXT NOT NULL,
      description   TEXT,
      price         REAL NOT NULL DEFAULT 0,
      old_price     REAL,
      badge         TEXT,             -- 'new' | 'sale' | 'hot' | '' (none)
      rating        REAL DEFAULT 5.0,
      image         TEXT,
      images        TEXT DEFAULT '[]', -- JSON array of extra images
      sizes         TEXT DEFAULT '[]', -- JSON array, e.g. ["S","M","L","XL"]
      colors        TEXT DEFAULT '[]', -- JSON array, e.g. ["Black","Pink"]
      stock         INTEGER DEFAULT 100,
      featured      INTEGER DEFAULT 0,
      active        INTEGER DEFAULT 1,
      sort_order    INTEGER DEFAULT 0,
      created_at    TEXT DEFAULT (datetime('now')),
      updated_at    TEXT DEFAULT (datetime('now'))
    );

    -- Guest checkout orders (no customer accounts — matches the site's guest-cart flow)
    CREATE TABLE IF NOT EXISTS orders (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name  TEXT NOT NULL,
      email          TEXT NOT NULL,
      phone          TEXT,
      address        TEXT,
      city           TEXT,
      items          TEXT NOT NULL DEFAULT '[]', -- JSON array [{id,name,price,qty}]
      subtotal       REAL NOT NULL DEFAULT 0,
      notes          TEXT,
      status         TEXT DEFAULT 'pending', -- pending | confirmed | shipped | delivered | cancelled
      created_at     TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS messages (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      email      TEXT,
      subject    TEXT,
      message    TEXT,
      status     TEXT DEFAULT 'unread',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      email        TEXT UNIQUE NOT NULL,
      subscribed_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      handle     TEXT,
      quote      TEXT NOT NULL,
      rating     INTEGER DEFAULT 5,
      photo      TEXT,
      verified   INTEGER DEFAULT 1,
      active     INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lookbook_items (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT,
      subtitle   TEXT,
      image      TEXT NOT NULL,
      active     INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS media (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      filename      TEXT NOT NULL,
      original_name TEXT,
      path          TEXT NOT NULL,
      mime_type     TEXT,
      size          INTEGER,
      alt_text      TEXT,
      folder        TEXT DEFAULT 'media',
      uploaded_at   TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS content_blocks (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS social_links (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      platform   TEXT NOT NULL,
      label      TEXT,
      url        TEXT NOT NULL,
      icon       TEXT,
      active     INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS seo_meta (
      page_key    TEXT PRIMARY KEY,
      title       TEXT,
      description TEXT,
      keywords    TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_slug);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_messages_status ON messages(status);
  `);
}

initSchema();

module.exports = db;
