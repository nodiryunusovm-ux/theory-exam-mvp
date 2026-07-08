/**
 * Custom error class for predictable, operational errors
 * (e.g. "email already in use", "invalid credentials").
 * Lets the centralized error middleware distinguish these
 * from unexpected bugs and respond with the right status code.
 */
export class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // optional: array of field-level validation errors
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}
