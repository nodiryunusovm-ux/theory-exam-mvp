import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

/**
 * Runs after a route's validator chain. If express-validator collected
 * any errors, format them into a single ApiError with field-level
 * detail so the frontend can map errors to specific inputs.
 */
export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    // With a single error, surface it as the top-level message too, so
    // screens that only show `message` still tell the user what's wrong.
    const message = formatted.length === 1 ? formatted[0].message : 'Validation failed';
    return next(new ApiError(400, message, formatted));
  }

  next();
};
