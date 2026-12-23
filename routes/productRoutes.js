const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/productController');
const { requireAuth } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');

router.get('/products', asyncHandler(ctrl.listPublic));

router.get('/admin/products', requireAuth, asyncHandler(ctrl.listAdmin));
router.get('/admin/products/:id', requireAuth, asyncHandler(ctrl.getOne));
router.post('/admin/products', requireAuth, verifyCsrfToken, asyncHandler(ctrl.create));
router.put('/admin/products/:id', requireAuth, verifyCsrfToken, asyncHandler(ctrl.update));
router.delete('/admin/products/:id', requireAuth, verifyCsrfToken, asyncHandler(ctrl.remove));

module.exports = router;
