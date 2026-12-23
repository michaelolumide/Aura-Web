const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/seoController');
const { requireAuth } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');

router.get('/seo', asyncHandler(ctrl.getAll));
router.get('/admin/seo', requireAuth, asyncHandler(ctrl.getAll));
router.get('/admin/seo/:pageKey', requireAuth, asyncHandler(ctrl.getOne));
router.put('/admin/seo/:pageKey', requireAuth, verifyCsrfToken, asyncHandler(ctrl.upsert));
router.delete('/admin/seo/:pageKey', requireAuth, verifyCsrfToken, asyncHandler(ctrl.remove));

module.exports = router;
