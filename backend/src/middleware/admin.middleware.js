import { ApiError } from '../utils/ApiError.js';

/**
 * Restricts a route to admin users only.
 * Must be used AFTER the `protect` middleware (which attaches req.user).
 */
export const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return next(new ApiError(403, 'Admin access required'));
  }
  next();
};
