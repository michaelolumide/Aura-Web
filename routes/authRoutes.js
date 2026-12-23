const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const auth = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimiter');
const { verifyCsrfToken } = require('../middleware/csrf');

router.post('/login', loginLimiter, asyncHandler(auth.login));
router.post('/logout', requireAuth, verifyCsrfToken, asyncHandler(auth.logout));
router.get('/me', requireAuth, asyncHandler(auth.me));
router.put('/password', requireAuth, verifyCsrfToken, asyncHandler(auth.changePassword));
router.put('/profile', requireAuth, verifyCsrfToken, asyncHandler(auth.updateProfile));

module.exports = router;
