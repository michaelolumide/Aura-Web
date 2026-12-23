const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/dashboardController');
const { requireAuth } = require('../middleware/auth');

router.get('/admin/dashboard/overview', requireAuth, asyncHandler(ctrl.overview));

module.exports = router;
