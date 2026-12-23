const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/newsletterController');
const { requireAuth } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');
const { contactLimiter } = require('../middleware/rateLimiter');

router.post('/newsletter', contactLimiter, asyncHandler(ctrl.subscribe));

router.get('/admin/newsletter', requireAuth, asyncHandler(ctrl.list));
router.get('/admin/newsletter/export', requireAuth, asyncHandler(ctrl.exportCsv));
router.delete('/admin/newsletter/:id', requireAuth, verifyCsrfToken, asyncHandler(ctrl.remove));

module.exports = router;
