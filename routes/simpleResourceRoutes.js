const express = require('express');
const router = express.Router();
const buildRouter = require('../utils/simpleRouter');
const resources = require('../controllers/simpleResources');

router.use(buildRouter(resources.categories, { publicPath: 'categories', adminPath: 'categories' }));
router.use(buildRouter(resources.testimonials, { publicPath: 'testimonials', adminPath: 'testimonials' }));
router.use(buildRouter(resources.lookbook, { publicPath: 'lookbook', adminPath: 'lookbook' }));
router.use(buildRouter(resources.socialLinks, { publicPath: 'social-links', adminPath: 'social-links' }));

module.exports = router;
