/**
 * Centralised error handler — must be registered LAST with app.use()
 */
const errorHandler = (err, req, res, _next) => {
  // Validation errors from express-validator are thrown as arrays
  if (Array.isArray(err)) {
    return res.status(422).json({ errors: err });
  }

  // PostgreSQL unique-violation (duplicate entry)
  if (err.code === '23505') {
    return res.status(409).json({ error: 'Duplicate entry — record already exists' });
  }

  // PostgreSQL foreign-key violation
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Referenced record does not exist' });
  }

  const statusCode = err.statusCode || err.status || 500;
  const message    = err.message    || 'Internal server error';

  if (process.env.NODE_ENV !== 'production') {
    console.error(err);
  }

  res.status(statusCode).json({ error: message });
};

/**
 * Tiny helper so controllers don't need try/catch boilerplate.
 * Usage:  router.get('/', asyncHandler(async (req, res) => { ... }))
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { errorHandler, asyncHandler };