/**
 * Custom error class for predictable, operational errors
 * (e.g. "email already in use", "invalid credentials").
 * Lets the centralized error middleware distinguish these
 * from unexpected bugs and respond with the right status code.
 *
 * `code` is an optional machine-readable reason (e.g. 'DAILY_LIMIT')
 * so the frontend can show a translated message instead of the
 * English `message`.
 */
export class ApiError extends Error {
  constructor(statusCode, message, errors = [], code = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // optional: array of field-level validation errors
    this.code = code;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}
