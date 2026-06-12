const express = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controllers/inventory.controller');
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
    body('name').trim().notEmpty(),
    body('sku').trim().notEmpty(),
    body('unit_cost').isFloat({ min: 0 }),
    body('unit_price').isFloat({ min: 0 }),
  ],
  validate,
  asyncHandler(ctrl.create)
);

router.patch('/:id',
  authorize('admin', 'manager'),
  param('id').isInt(),
  validate,
  asyncHandler(ctrl.update)
);

// Stock adjustment: { delta: +5, reason: "restock" }
router.patch('/:id/adjust',
  [
    body('delta').isInt().withMessage('delta must be an integer'),
    body('reason').optional().isString(),
  ],
  validate,
  asyncHandler(ctrl.adjustStock)
);

router.delete('/:id',
  authorize('admin'),
  param('id').isInt(),
  validate,
  asyncHandler(ctrl.remove)
);

module.exports = router;