/**
 * Run once with:  npm run create-admin
 *
 * Reads ADMIN_USERNAME / ADMIN_PASSWORD from .env, hashes the password with
 * bcrypt, and stores the admin account in the database. Safe to re-run: if
 * an admin with the same username already exists, it updates the password
 * instead of creating a duplicate (useful for resetting a forgotten password
 * by editing .env and re-running this script).
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/database');

async function main() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'Administrator';
  const email = process.env.ADMIN_EMAIL || null;

  if (!username || !password) {
    console.error('❌ ADMIN_USERNAME and ADMIN_PASSWORD must be set in .env');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('❌ ADMIN_PASSWORD should be at least 8 characters.');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);
  const existing = db.prepare('SELECT id FROM admins WHERE username = ?').get(username);

  if (existing) {
    db.prepare("UPDATE admins SET password_hash = ?, name = ?, email = ?, updated_at = datetime('now') WHERE id = ?")
      .run(hash, name, email, existing.id);
    console.log(`✅ Updated existing admin account "${username}".`);
  } else {
    db.prepare('INSERT INTO admins (username, password_hash, name, email) VALUES (?, ?, ?, ?)')
      .run(username, hash, name, email);
    console.log(`✅ Created admin account "${username}".`);
  }

  console.log('\nYou can now log in at /admin/login.html with the credentials from your .env file.');
  console.log('For security, consider removing ADMIN_PASSWORD from .env after this step (it is no longer needed).');
}

main().catch((err) => {
  console.error('❌ Failed to create admin account:', err);
  process.exit(1);
});
