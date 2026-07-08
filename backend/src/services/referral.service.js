import { customAlphabet } from 'nanoid';
import { User } from '../models/User.model.js';
import { Referral } from '../models/Referral.model.js';
import { ApiError } from '../utils/ApiError.js';

// Unambiguous alphabet — no 0/O, 1/I/L confusion
const generateCode = customAlphabet('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 8);

/**
 * Returns the user's referral code, generating and persisting one
 * on first request (codes aren't generated at registration to avoid
 * unnecessary uniqueness-retry work for users who never share).
 */
export const getOrCreateReferralCode = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  if (user.referralCode) return user.referralCode;

  // Retry on the rare collision (8-char alphabet space is huge, but be safe)
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const exists = await User.findOne({ referralCode: code });
    if (!exists) {
      user.referralCode = code;
      await user.save();
      return code;
    }
  }
  throw new ApiError(500, 'Could not generate a unique referral code, please try again');
};

/**
 * Called during registration when a `ref` code was supplied.
 * Creates a pending Referral record. Does NOT grant any reward yet —
 * rewards are only granted once the referee completes their first test,
 * to prevent reward farming with throwaway accounts.
 */
export const applyReferralCode = async (refereeId, code) => {
  if (!code) return null;

  const referrer = await User.findOne({ referralCode: code.toUpperCase() });
  if (!referrer) return null; // invalid/unknown code — silently ignore, don't block registration

  if (referrer._id.toString() === refereeId.toString()) {
    return null; // can't refer yourself
  }

  // Guard against double-application (e.g. duplicate request)
  const existing = await Referral.findOne({ referee: refereeId });
  if (existing) return existing;

  const referee = await User.findById(refereeId);
  referee.referredBy = referrer._id;
  await referee.save();

  return Referral.create({
    referrer: referrer._id,
    referee: refereeId,
  });
};

/**
 * Grants Premium days to a user, stacking on top of any existing
 * (even expired) subscription — days always accumulate, never reset.
 */
const grantPremiumDays = async (userId, days) => {
  const user = await User.findById(userId);
  if (!user) return;

  const now = new Date();
  const currentExpiry = user.subscriptionExpiresAt && user.subscriptionExpiresAt > now
    ? user.subscriptionExpiresAt
    : now; // if expired or never had one, start counting from now

  const newExpiry = new Date(currentExpiry);
  newExpiry.setDate(newExpiry.getDate() + days);

  user.subscription = 'premium';
  user.subscriptionExpiresAt = newExpiry;
  await user.save();
};

/**
 * Called after a user completes their first TestAttempt.
 * If they were referred and the referral hasn't been rewarded yet,
 * grants +3 days Premium to both referrer and referee, and increments
 * the referrer's counters. Idempotent — safe to call on every test
 * completion; only fires once per referral.
 */
export const completeReferralIfEligible = async (refereeId) => {
  const referral = await Referral.findOne({ referee: refereeId, status: 'pending' });
  if (!referral) return null;

  referral.status = 'completed';
  referral.completedAt = new Date();
  referral.referrerRewarded = true;
  referral.refereeRewarded = true;
  await referral.save();

  await grantPremiumDays(referral.referrer, referral.referrerRewardDays);
  await grantPremiumDays(referral.referee, referral.refereeRewardDays);

  await User.findByIdAndUpdate(referral.referrer, {
    $inc: {
      referralCount: 1,
      referralDaysEarned: referral.referrerRewardDays,
    },
  });

  return referral;
};

export const getReferralStats = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  const referrals = await Referral.find({ referrer: userId })
    .populate('referee', 'name createdAt')
    .sort({ createdAt: -1 });

  const completed = referrals.filter((r) => r.status === 'completed');
  const pending = referrals.filter((r) => r.status === 'pending');

  return {
    referralCode: user.referralCode,
    referralCount: user.referralCount,
    referralDaysEarned: user.referralDaysEarned,
    completed: completed.map((r) => ({
      name: r.referee?.name,
      joinedAt: r.referee?.createdAt,
      completedAt: r.completedAt,
      daysEarned: r.referrerRewardDays,
    })),
    pendingCount: pending.length,
  };
};
