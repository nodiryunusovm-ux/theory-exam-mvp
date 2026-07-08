/**
 * Wraps async route handlers so any thrown/rejected error is
 * automatically forwarded to next() — and therefore to our
 * centralized error middleware — without try/catch boilerplate
 * in every single controller.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
