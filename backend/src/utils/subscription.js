/**
 * One place for "is this user Premium right now?" so every feature
 * (tests, exams, battles, the UI via /auth/me) agrees on the answer.
 *
 * A premium user with no expiry date (e.g. granted manually by an admin)
 * stays premium until someone changes it.
 */
export const isPremiumActive = (user) =>
  user?.subscription === 'premium' &&
  (!user.subscriptionExpiresAt || new Date(user.subscriptionExpiresAt) > new Date());

/**
 * Persists the downgrade of an expired subscription. Called from the auth
 * middleware, so every request sees an up-to-date `subscription` value.
 */
export const downgradeIfExpired = async (user) => {
  if (
    user?.subscription === 'premium' &&
    user.subscriptionExpiresAt &&
    new Date(user.subscriptionExpiresAt) <= new Date()
  ) {
    user.subscription = 'free';
    user.subscriptionExpiresAt = null;
    await user.save();
  }
  return user;
};

/**
 * New expiry date after adding a period. Time left on an active
 * subscription is kept: the period is added on top of it, never reset.
 */
export const extendedExpiry = (currentExpiry, { months = 0, days = 0 } = {}) => {
  const now = new Date();
  const base = currentExpiry && new Date(currentExpiry) > now ? new Date(currentExpiry) : now;
  const next = new Date(base);
  if (months) next.setMonth(next.getMonth() + months);
  if (days) next.setDate(next.getDate() + days);
  return next;
};
