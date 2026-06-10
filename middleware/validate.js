/**
 * Request Validation Middleware
 *
 * Provides individual validator functions that can be composed as
 * middleware chains on any route.
 *
 * Validators call next() on success or next(err) with a 400 status
 * on failure so the global errorHandler renders the response.
 */

/**
 * Creates a 400 Bad Request error.
 * @param {string} message - Human-readable description of what failed.
 * @returns {Error}
 */
const createValidationError = (message) => {
  const err = new Error(message);
  err.status = 400;
  return err;
};

/**
 * Validates the body of a POST /transactions request.
 * Required fields: description (string), amount (number), type ('income' | 'expense')
 */
const validateTransaction = (req, res, next) => {
  const { description, amount, type } = req.body;

  if (!description || typeof description !== 'string' || description.trim() === '') {
    return next(createValidationError('"description" is required and must be a non-empty string.'));
  }

  if (amount === undefined || amount === null) {
    return next(createValidationError('"amount" is required.'));
  }

  const numericAmount = Number(amount);
  if (isNaN(numericAmount) || numericAmount === 0) {
    return next(createValidationError('"amount" must be a non-zero number.'));
  }

  if (!type || !['income', 'expense'].includes(type)) {
    return next(createValidationError('"type" is required and must be either "income" or "expense".'));
  }

  // Attach sanitised values so route handlers don't have to repeat conversion
  req.validatedBody = {
    description: description.trim(),
    amount: numericAmount,
    type,
  };

  next();
};

/**
 * Validates that the :id route parameter is a non-empty string.
 * UUID format validation is intentionally loose — the route handler
 * will return 404 if the id does not match any stored record.
 */
const validateId = (req, res, next) => {
  const { id } = req.params;

  if (!id || typeof id !== 'string' || id.trim() === '') {
    return next(createValidationError('"id" route parameter is required.'));
  }

  next();
};

module.exports = { validateTransaction, validateId };
