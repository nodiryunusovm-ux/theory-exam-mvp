import { ApiError } from '../utils/ApiError.js';

/**
 * Catches any request that didn't match a defined route and forwards
 * a consistent 404 ApiError to the centralized error handler.
 */
export const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};
