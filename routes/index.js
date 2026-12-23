const express = require('express');
const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/', require('./productRoutes'));
router.use('/', require('./simpleResourceRoutes'));
router.use('/', require('./messageRoutes'));
router.use('/', require('./orderRoutes'));
router.use('/', require('./newsletterRoutes'));
router.use('/', require('./contentRoutes'));
router.use('/', require('./settingsRoutes'));
router.use('/', require('./seoRoutes'));
router.use('/', require('./mediaRoutes'));
router.use('/', require('./dashboardRoutes'));

module.exports = router;
