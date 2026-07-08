import { User } from '../models/User.model.js';
import { generateToken } from '../utils/generateToken.js';
import { ApiError } from '../utils/ApiError.js';
import { applyReferralCode } from './referral.service.js';

/**
 * Registers a new user.
 * - Checks email uniqueness explicitly (clearer error than relying
 *   solely on the Mongo duplicate-key error bubbling up).
 * - Password hashing happens in the User model's pre('save') hook,
 *   not here — keeps hashing logic co-located with the schema that
 *   owns the password field.
 * - If a referral code was supplied (e.g. from a ?ref= link), links
 *   the new user to their referrer. No reward is granted at this
 *   point — that only happens once the referee completes their first
 *   test, to prevent reward farming with throwaway accounts.
 */
export const registerUser = async ({ name, email, password, referralCode }) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password });

  if (referralCode) {
    // Referral linking is best-effort — an invalid/unknown code should
    // never block registration, so failures here are swallowed.
    try {
      await applyReferralCode(user._id, referralCode);
    } catch {
      // ignore — registration still succeeds without a referral link
    }
  }

  // Re-fetch so the returned object reflects any referral link just
  // applied above (applyReferralCode mutates a separately-fetched
  // document, not this in-memory `user` instance).
  const finalUser = referralCode ? (await User.findById(user._id)) || user : user;
  const token = generateToken(finalUser._id);

  return { user: finalUser, token };
};

/**
 * Authenticates a user by email + password.
 * Uses a generic error message for both "no such user" and "wrong
 * password" cases — this is intentional, to avoid leaking which
 * emails are registered (a common account-enumeration vector).
 */
export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user._id);

  return { user, token };
};
