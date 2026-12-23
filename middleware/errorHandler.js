const AppError = require('../utils/AppError');

/* 404 handler — must be registered after all routes */
function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/* Central error handler — must be registered last (4 args = Express error middleware) */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let { statusCode, message } = err;

  if (!statusCode) statusCode = 500;

  // Multer file-size / upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid or expired session. Please log in again.';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please log in again.';
  }

  // CSRF errors
  if (err.code === 'EBADCSRFTOKEN') {
    statusCode = 403;
    message = 'Invalid security token. Please refresh the page and try again.';
  }

  if (statusCode >= 500) {
    // Log full detail server-side; never leak internals to the client.
    console.error('[ERROR]', err);
    if (process.env.NODE_ENV === 'production') {
      message = 'Something went wrong on our end. Please try again shortly.';
    }
  }

  res.status(statusCode).json({
    success: false,
    message: message || 'Unexpected error',
  });
}

module.exports = { notFound, errorHandler };
