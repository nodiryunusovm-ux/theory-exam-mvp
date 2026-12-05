import { env } from '../config/env.js';

/**
 * Centralized error handler — the single place that decides how
 * errors look to the client. Handles our own ApiError instances,
 * common Mongoose errors (bad ObjectId, duplicate key, validation),
 * and falls back to a generic 500 for anything unexpected so we
 * never leak stack traces in production.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || [];

  // Mongoose: invalid ObjectId format (e.g. /api/users/123abc)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for field "${err.path}"`;
  }

  // Mongoose: duplicate key (e.g. email already registered)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `An account with this ${field} already exists`;
  }

  // Mongoose: schema validation failed at the DB layer
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = 'Validation failed';
  }

  if (env.nodeEnv === 'development' && statusCode === 500) {
    // eslint-disable-next-line no-console
    console.error(err.stack);
  }

  // Only our own string codes (ApiError) — not Mongo's numeric ones like 11000.
  const code = err.isOperational && typeof err.code === 'string' ? err.code : undefined;

  res.status(statusCode).json({
    success: false,
    message,
    ...(code && { code }),
    ...(errors.length > 0 && { errors }),
    ...(env.nodeEnv === 'development' && statusCode === 500 && { stack: err.stack }),
  });
};
