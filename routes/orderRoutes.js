const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/orderController');
const { requireAuth } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');
const { contactLimiter } = require('../middleware/rateLimiter');

router.post('/orders', contactLimiter, asyncHandler(ctrl.submit));

router.get('/admin/orders', requireAuth, asyncHandler(ctrl.list));
router.get('/admin/orders/export', requireAuth, asyncHandler(ctrl.exportCsv));
router.put('/admin/orders/:id/status', requireAuth, verifyCsrfToken, asyncHandler(ctrl.setStatus));
router.delete('/admin/orders/:id', requireAuth, verifyCsrfToken, asyncHandler(ctrl.remove));

module.exports = router;
