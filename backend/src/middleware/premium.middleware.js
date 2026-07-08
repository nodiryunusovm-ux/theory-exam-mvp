import { ApiError } from '../utils/ApiError.js';

/**
 * Blocks access if user doesn't have an active premium subscription.
 * Must be used AFTER `protect` middleware.
 * Also auto-downgrades expired subscriptions.
 */
export const premiumOnly = async (req, res, next) => {
  const user = req.user;

  // Check if subscription has expired
  if (
    user.subscription === 'premium' &&
    user.subscriptionExpiresAt &&
    new Date() > new Date(user.subscriptionExpiresAt)
  ) {
    user.subscription = 'free';
    user.subscriptionExpiresAt = null;
    await user.save();
  }

  if (user.subscription !== 'premium') {
    return next(new ApiError(403, 'Premium subscription required'));
  }

  next();
};

/**
 * Rate-limits free users to 3 tests per day.
 * Premium users have unlimited tests.
 * Must be used AFTER `protect` middleware.
 */
export const checkDailyLimit = async (req, res, next) => {
  const user = req.user;
  const FREE_DAILY_LIMIT = 3;

  // Premium users have no limit
  if (user.subscription === 'premium') return next();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lastDate = user.dailyTestDate ? new Date(user.dailyTestDate) : null;
  if (lastDate) lastDate.setHours(0, 0, 0, 0);

  // Reset counter if last test was on a different day
  const isNewDay = !lastDate || lastDate.getTime() !== today.getTime();
  if (isNewDay) {
    user.dailyTestCount = 0;
    user.dailyTestDate = new Date();
    await user.save();
  }

  if (user.dailyTestCount >= FREE_DAILY_LIMIT) {
    return next(
      new ApiError(
        403,
        `Free plan allows ${FREE_DAILY_LIMIT} tests per day. Upgrade to Premium for unlimited access.`
      )
    );
  }

  // Increment counter
  user.dailyTestCount += 1;
  await user.save();

  next();
};
