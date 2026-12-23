const crudFactory = require('../utils/crudFactory');

const categories = crudFactory({
  table: 'categories',
  fields: ['name', 'slug', 'sort_order'],
});

const testimonials = crudFactory({
  table: 'testimonials',
  fields: ['name', 'handle', 'quote', 'rating', 'photo', 'verified', 'active', 'sort_order'],
  publicWhere: 'active = 1',
});

const lookbook = crudFactory({
  table: 'lookbook_items',
  fields: ['title', 'subtitle', 'image', 'active', 'sort_order'],
  publicWhere: 'active = 1',
});

const socialLinks = crudFactory({
  table: 'social_links',
  fields: ['platform', 'label', 'url', 'icon', 'active', 'sort_order'],
  publicWhere: 'active = 1',
});

module.exports = { categories, testimonials, lookbook, socialLinks };
