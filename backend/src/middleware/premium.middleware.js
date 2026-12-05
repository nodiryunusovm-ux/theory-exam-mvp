import { ApiError } from '../utils/ApiError.js';
import { isPremiumActive } from '../utils/subscription.js';

/**
 * Blocks access if user doesn't have an active premium subscription.
 * Must be used AFTER `protect` middleware (which also downgrades
 * expired subscriptions).
 *
 * The free-plan daily test limit lives in test.service.js, where it is
 * counted atomically and only once a test has actually been created.
 */
export const premiumOnly = (req, res, next) => {
  if (!isPremiumActive(req.user)) {
    return next(new ApiError(403, 'Premium subscription required', [], 'PREMIUM_REQUIRED'));
  }
  next();
};
