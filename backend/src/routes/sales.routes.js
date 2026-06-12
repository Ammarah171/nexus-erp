const express = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controllers/sales.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

const router = express.Router();
router.use(authenticate);

router.get('/',                asyncHandler(ctrl.getAll));
router.get('/:id',             param('id').isInt(), validate, asyncHandler(ctrl.getOne));
router.get('/:id/pdf',         param('id').isInt(), validate, asyncHandler(ctrl.exportPdf));

router.post('/',
  authorize('admin', 'manager', 'staff'),
  [
    body('customer_name').trim().notEmpty(),
    body('items').isArray({ min: 1 }),
    body('items.*.product_id').isInt(),
    body('items.*.quantity').isInt({ min: 1 }),
    body('items.*.unit_price').isFloat({ min: 0 }),
  ],
  validate,
  asyncHandler(ctrl.create)
);

// PATCH status only — no full replacement of invoices
router.patch('/:id/status',
  authorize('admin', 'manager'),
  [
    param('id').isInt(),
    body('status').isIn(['draft','pending','paid','overdue','cancelled']),
  ],
  validate,
  asyncHandler(ctrl.updateStatus)
);

module.exports = router;