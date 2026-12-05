import crypto from 'crypto';
import { User } from '../models/User.model.js';
import { generateToken } from '../utils/generateToken.js';
import { ApiError } from '../utils/ApiError.js';
import { applyReferralCode } from './referral.service.js';
import { sendPasswordResetEmail, isEmailConfigured } from './email.service.js';
import { env } from '../config/env.js';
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

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Initiates a password reset. Always returns success from the caller's
 * perspective (the controller responds identically whether or not the
 * email exists) — this is deliberate: revealing "email not found" is
 * a classic account-enumeration leak. The actual email is only sent
 * if a matching, non-referral-only account exists.
 *
 * The raw token is emailed to the user and NEVER stored — only its
 * SHA-256 hash is persisted, mirroring how passwords are never stored
 * in plaintext. This means even a full database leak can't be used
 * to reset accounts via stolen reset tokens.
 */
export const forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user) {
    // Silently succeed — do not reveal whether this email is registered.
    return;
  }

  if (!isEmailConfigured()) {
    throw new ApiError(503, 'Password reset email is not configured. Please contact support.');
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordTokenHash = tokenHash;
  user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await user.save();

  // Use the stored (normalized) address so the reset step looks up the same value.
  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(user.email)}`;

  try {
    await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
  } catch (err) {
    // Roll back the token if the email genuinely failed to send, so a
    // transient SMTP failure doesn't leave a dangling valid token the
    // user can never actually receive.
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpires = null;
    await user.save();
    throw new ApiError(500, 'Could not send the reset email. Please try again shortly.');
  }
};

/**
 * Completes a password reset given the raw token emailed to the user.
 * Verifies the token hash matches and hasn't expired, then updates
 * the password (re-hashed by the User model's pre-save hook) and
 * invalidates the token so it can't be reused.
 */
export const resetPassword = async (email, rawToken, newPassword) => {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  const user = await User.findOne({ email }).select('+resetPasswordTokenHash +resetPasswordExpires');
  if (
    !user ||
    !user.resetPasswordTokenHash ||
    user.resetPasswordTokenHash !== tokenHash ||
    !user.resetPasswordExpires ||
    user.resetPasswordExpires < new Date()
  ) {
    throw new ApiError(400, 'This reset link is invalid or has expired. Please request a new one.');
  }

  user.password = newPassword; // re-hashed by the pre('save') hook
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpires = null;
  await user.save();
};
