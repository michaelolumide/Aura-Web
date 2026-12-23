const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/mediaController');
const { requireAuth } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');
const { dynamicUploader } = require('../middleware/upload');

router.get('/admin/media', requireAuth, asyncHandler(ctrl.list));
router.post('/admin/media/upload', requireAuth, verifyCsrfToken, dynamicUploader.array('files', 10), asyncHandler(ctrl.upload));
router.put('/admin/media/:id', requireAuth, verifyCsrfToken, asyncHandler(ctrl.updateAltText));
router.delete('/admin/media/:id', requireAuth, verifyCsrfToken, asyncHandler(ctrl.remove));

module.exports = router;
