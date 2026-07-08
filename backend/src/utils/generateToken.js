import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Signs a JWT containing the user's id. We deliberately keep the
 * payload minimal (just the id) — anything else (role, email) should
 * be re-fetched from the DB when needed, so a token never goes stale
 * relative to the user's actual current state.
 */
export const generateToken = (userId) => {
  return jwt.sign({ id: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};
