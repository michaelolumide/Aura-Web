const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/contentController');
const { requireAuth } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');

router.get('/content', asyncHandler(ctrl.getAllPublic));
router.get('/admin/content', requireAuth, asyncHandler(ctrl.getAllAdmin));
router.put('/admin/content', requireAuth, verifyCsrfToken, asyncHandler(ctrl.bulkUpsert));
router.delete('/admin/content/:key', requireAuth, verifyCsrfToken, asyncHandler(ctrl.remove));

module.exports = router;
