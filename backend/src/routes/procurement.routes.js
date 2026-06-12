const express = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controllers/procurement.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

const router = express.Router();
router.use(authenticate);

router.get('/',    asyncHandler(ctrl.getAll));
router.get('/:id', param('id').isInt(), validate, asyncHandler(ctrl.getOne));

router.post('/',
  authorize('admin', 'manager'),
  [
    body('supplier').trim().notEmpty(),
    body('items').isArray({ min: 1 }).withMessage('At least one item required'),
    body('items.*.product_id').isInt(),
    body('items.*.quantity').isInt({ min: 1 }),
    body('items.*.unit_cost').isFloat({ min: 0 }),
  ],
  validate,
  asyncHandler(ctrl.create)
);

// Advance PO through lifecycle: draft → pending → in_transit → received
router.patch('/:id/advance',
  authorize('admin', 'manager'),
  param('id').isInt(),
  validate,
  asyncHandler(ctrl.advance)
);

module.exports = router;