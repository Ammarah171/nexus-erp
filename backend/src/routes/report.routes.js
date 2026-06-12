const express = require('express');
const ctrl = require('../controllers/report.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

const router = express.Router();
router.use(authenticate);

router.get('/dashboard',          asyncHandler(ctrl.dashboard));
router.get('/export/employees',   authorize('admin','manager'), asyncHandler(ctrl.exportEmployees));
router.get('/export/sales',       authorize('admin','manager'), asyncHandler(ctrl.exportSales));
router.get('/export/inventory',   authorize('admin','manager'), asyncHandler(ctrl.exportInventory));

module.exports = router;