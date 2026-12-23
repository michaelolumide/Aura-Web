const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/messageController');
const { requireAuth } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');
const { contactLimiter } = require('../middleware/rateLimiter');

router.post('/messages', contactLimiter, asyncHandler(ctrl.submit));

router.get('/admin/messages', requireAuth, asyncHandler(ctrl.list));
router.put('/admin/messages/:id/status', requireAuth, verifyCsrfToken, asyncHandler(ctrl.setStatus));
router.delete('/admin/messages/:id', requireAuth, verifyCsrfToken, asyncHandler(ctrl.remove));

module.exports = router;
