import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.model.js';
import { downgradeIfExpired } from '../utils/subscription.js';

/**
 * Like `protect` but doesn't reject unauthenticated requests.
 * Attaches req.user if a valid token is present, otherwise continues.
 * Used for routes that are public but show extra content to admins.
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id);
      if (user) req.user = await downgradeIfExpired(user);
    }
  } catch {
    // Invalid token — just continue as unauthenticated
  }
  next();
};
