/**
 * Run once with:  npm run seed
 * Populates the database with the content already live on the Aura Boutique
 * site, so switching the frontend over to the CMS is invisible. Safe to
 * re-run — every insert is guarded against duplicates.
 */
const db = require('../config/database');

function already(table, where, params = []) {
  return db.prepare(`SELECT COUNT(*) AS c FROM ${table} WHERE ${where}`).get(...params).c > 0;
}

function seedCategories() {
  const cats = [
    ['Women', 'women'],
    ['Men', 'men'],
    ['Accessories', 'accessories'],
  ];
  const insert = db.prepare('INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, ?)');
  cats.forEach(([name, slug], i) => { if (!already('categories', 'slug = ?', [slug])) insert.run(name, slug, i); });
}

function seedProducts() {
  const products = [
    ['Velvet Bloom Midi Dress', 'women', 189, 249, 'sale', 4.8, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=600&q=80', 'Flowing midi dress in soft velvet with a flattering silhouette.'],
    ['Oversized Denim Jacket', 'women', 159, null, 'new', 4.9, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=80', 'Relaxed-fit denim jacket with a lived-in wash.'],
    ["Classic Men's Blazer", 'men', 229, null, '', 4.7, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600&q=80', 'Tailored blazer for a sharp, versatile look.'],
    ['Gold Statement Earrings', 'accessories', 45, 65, 'hot', 4.9, 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&q=80', 'Bold statement earrings finished in gold plating.'],
    ['Satin Wrap Blouse', 'women', 99, null, 'new', 4.6, 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?w=600&q=80', 'Elegant satin blouse with a flattering wrap neckline.'],
    ["Men's Cargo Trousers", 'men', 119, null, '', 4.5, 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=600&q=80', 'Utility-inspired cargo trousers built for everyday wear.'],
    ['Structured Leather Tote', 'accessories', 175, 220, 'sale', 4.8, 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=600&q=80', 'Structured leather tote with plenty of room for essentials.'],
    ['Pleated Wide-Leg Trousers', 'women', 139, null, 'hot', 4.7, 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600&q=80', 'Flowing pleated trousers with a wide, elegant leg.'],
  ];

  const catRows = db.prepare('SELECT id, slug FROM categories').all();
  const catIdBySlug = Object.fromEntries(catRows.map((c) => [c.slug, c.id]));

  const insert = db.prepare(`
    INSERT INTO products (category_id, category_slug, name, description, price, old_price, badge, rating, image, featured, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  products.forEach(([name, cat, price, oldPrice, badge, rating, img, desc], i) => {
    if (already('products', 'name = ?', [name])) return;
    insert.run(catIdBySlug[cat] || null, cat, name, desc, price, oldPrice, badge, rating, img, badge === 'hot' ? 1 : 0, i);
  });
}

function seedLookbook() {
  const items = [
    ['Summer Goddess', 'Collection SS25', 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80'],
    ['Urban Bliss', 'Streetwear Edit', 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&q=80'],
    ['Golden Hour', 'Evening Looks', 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=600&q=80'],
    ['Street Energy', 'Casual Drops', 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=600&q=80'],
    ['Soft Power', 'Pastel Edit', 'https://images.unsplash.com/photo-1548454782-15b189d129ab?w=600&q=80'],
    ['Boho Dream', 'Festival Looks', 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=600&q=80'],
    ['Night Mode', 'Party Pieces', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&q=80'],
    ["Him Edit", "Men's Drop", 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80'],
  ];
  const insert = db.prepare('INSERT INTO lookbook_items (title, subtitle, image, sort_order) VALUES (?, ?, ?, ?)');
  items.forEach(([title, subtitle, img], i) => { if (!already('lookbook_items', 'image = ?', [img])) insert.run(title, subtitle, img, i); });
}

function seedTestimonials() {
  const items = [
    ['Amara K.', '@amara.styles', 'The quality is unreal for the price. Every piece feels like it was made just for me. AURA has completely changed my wardrobe game.', 5],
    ['Jaden M.', '@jadenwears', "Finally a brand that gets both men's and women's fashion right. The blazer I got is now my go-to for everything.", 5],
    ['Priya S.', '@priya.aesthetic', "Fast shipping, gorgeous packaging, and the clothes photograph even better in person. I'm obsessed with this brand.", 5],
  ];
  const insert = db.prepare('INSERT INTO testimonials (name, handle, quote, rating, sort_order) VALUES (?, ?, ?, ?, ?)');
  items.forEach(([name, handle, quote, rating], i) => { if (!already('testimonials', 'name = ? AND quote = ?', [name, quote])) insert.run(name, handle, quote, rating, i); });
}

function seedSocialLinks() {
  const links = [
    { platform: 'whatsapp', label: 'WhatsApp', url: 'https://wa.me/1234567890', icon: '💬', sort_order: 0 },
    { platform: 'instagram', label: 'Instagram', url: 'https://instagram.com/auraboutique', icon: '📷', sort_order: 1 },
  ];
  const insert = db.prepare('INSERT INTO social_links (platform, label, url, icon, sort_order) VALUES (?, ?, ?, ?, ?)');
  links.forEach((l) => { if (!already('social_links', 'platform = ?', [l.platform])) insert.run(l.platform, l.label, l.url, l.icon, l.sort_order); });
}

function seedContentAndSettings() {
  const content = {
    'hero.eyebrow': 'New Season Collection 2025',
    'hero.sub': 'Curated fashion for the bold, the free, and the fiercely individual. Explore looks that speak before you do.',
    'promo.title': 'Flash Sale',
    'promo.desc': 'Up to 40% off selected styles — while stocks last.',
    'contact.whatsapp': 'https://wa.me/1234567890',
    'contact.instagram': 'https://instagram.com/auraboutique',
    'contact.instagram_handle': '@auraboutique',
    'contact.email': 'hello@auraboutique.com',
    'sale.end_datetime': '',
  };
  const settings = {
    site_name: 'AURA Boutique',
    currency_symbol: '$',
  };

  const upsertContent = db.prepare(`INSERT INTO content_blocks (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING`);
  for (const [k, v] of Object.entries(content)) upsertContent.run(k, v);
  const upsertSettings = db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING`);
  for (const [k, v] of Object.entries(settings)) upsertSettings.run(k, v);
}

function run() {
  seedCategories();
  seedProducts();
  seedLookbook();
  seedTestimonials();
  seedSocialLinks();
  seedContentAndSettings();
  console.log('✅ Database seeded with the boutique\'s current content.');
  console.log('   Run "npm run create-admin" next if you haven\'t already created your admin login.');
}

run();
