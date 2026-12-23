const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/settingsController');
const { requireAuth } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');

router.get('/settings', asyncHandler(ctrl.getAllPublic));
router.get('/admin/settings', requireAuth, asyncHandler(ctrl.getAllAdmin));
router.put('/admin/settings', requireAuth, verifyCsrfToken, asyncHandler(ctrl.bulkUpsert));

module.exports = router;
