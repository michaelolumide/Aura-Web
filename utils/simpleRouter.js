const express = require('express');
const asyncHandler = require('./asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');

/**
 * @param {Object} ctrl               - controller from crudFactory()
 * @param {Object} opts
 * @param {string} opts.publicPath    - e.g. 'services' -> exposed at GET /api/services
 * @param {string} opts.adminPath     - e.g. 'services' -> exposed at /api/admin/services
 * @param {boolean} [opts.hasPublicList=true]
 */
function buildRouter(ctrl, { publicPath, adminPath, hasPublicList = true }) {
  const router = express.Router();

  if (hasPublicList) {
    router.get(`/${publicPath}`, asyncHandler(ctrl.list({ publicOnly: true })));
  }

  router.get(`/admin/${adminPath}`, requireAuth, asyncHandler(ctrl.list({ publicOnly: false })));
  router.get(`/admin/${adminPath}/:id`, requireAuth, asyncHandler(ctrl.getOne));
  router.post(`/admin/${adminPath}`, requireAuth, verifyCsrfToken, asyncHandler(ctrl.create));
  router.put(`/admin/${adminPath}/reorder`, requireAuth, verifyCsrfToken, asyncHandler(ctrl.reorder));
  router.put(`/admin/${adminPath}/:id`, requireAuth, verifyCsrfToken, asyncHandler(ctrl.update));
  router.delete(`/admin/${adminPath}/:id`, requireAuth, verifyCsrfToken, asyncHandler(ctrl.remove));

  return router;
}

module.exports = buildRouter;
