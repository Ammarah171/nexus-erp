const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/accounting.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

const router = express.Router();
router.use(authenticate);

router.get('/accounts',          asyncHandler(ctrl.getAccounts));
router.get('/balance-sheet',     asyncHandler(ctrl.balanceSheet));
router.get('/income-statement',  asyncHandler(ctrl.incomeStatement));

router.post('/journal',
  authorize('admin', 'manager'),
  [
    body('description').trim().notEmpty(),
    body('entries').isArray({ min: 2 }).withMessage('Journal needs at least 2 entries'),
    body('entries.*.account_id').isInt(),
    body('entries.*.debit').optional().isFloat({ min: 0 }),
    body('entries.*.credit').optional().isFloat({ min: 0 }),
  ],
  validate,
  asyncHandler(ctrl.postJournal)
);

module.exports = router;