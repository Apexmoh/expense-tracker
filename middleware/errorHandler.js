/**
 * Global Error Handling Middleware
 *
 * Catches any error passed via next(err) from route handlers and
 * returns a consistent JSON error response.  The HTTP status code is
 * taken from err.status (set by validation middleware) or falls back
 * to 500 for unexpected server errors.
 */

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const statusCode = err.status || 500;
  const message = err.message || 'Internal Server Error';

  console.error(`[${new Date().toISOString()}] ${statusCode} — ${message}`);

  res.status(statusCode).json({
    success: false,
    error: {
      status: statusCode,
      message,
    },
  });
};

module.exports = errorHandler;
