const express = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controllers/employee.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

const router = express.Router();

// All employee routes require a valid JWT
router.use(authenticate);

router.get('/',           asyncHandler(ctrl.getAll));
router.get('/stats',      asyncHandler(ctrl.summary));
router.get('/:id',
  param('id').isInt(),
  validate,
  asyncHandler(ctrl.getOne)
);

router.post('/',
  authorize('admin', 'manager'),
  [
    body('name').trim().notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('department').notEmpty(),
    body('role').notEmpty(),
    body('salary').isFloat({ min: 0 }),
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

router.delete('/:id',
  authorize('admin'),
  param('id').isInt(),
  validate,
  asyncHandler(ctrl.remove)
);

module.exports = router;