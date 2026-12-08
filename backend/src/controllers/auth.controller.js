import * as telegramAuth from '../services/telegramAuth.service.js';
import { getBotUsername } from '../services/telegramBot.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { registerUser, loginUser, forgotPassword, resetPassword } from '../services/auth.service.js';

// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, referralCode } = req.body;

  const { user, token } = await registerUser({ name, email, password, referralCode });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { user, token },
  });
});

// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const { user, token } = await loginUser({ email, password });

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data: { user, token },
  });
});

// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  // req.user is attached by the `protect` middleware
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPasswordHandler = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required' });
  }

  await forgotPassword(email);

  // Always the same response, regardless of whether the email exists —
  // prevents attackers from using this endpoint to enumerate accounts.
  res.status(200).json({
    success: true,
    message: "If an account with that email exists, we've sent a password reset link.",
  });
});

// @route   POST /api/auth/reset-password
// @access  Public
export const resetPasswordHandler = asyncHandler(async (req, res) => {
  const { email, token, password, confirmPassword } = req.body;

  if (!email || !token || !password) {
    return res.status(400).json({ success: false, message: 'Email, token, and new password are required' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'Passwords do not match' });
  }
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
  }

  await resetPassword(email, token, password);

  res.status(200).json({
    success: true,
    message: 'Your password has been reset. You can now log in with your new password.',
  });
});
// @route   GET /api/auth/telegram/config
// @access  Public — whether the "Log in with Telegram" button should be shown.
export const telegramConfig = (req, res) => {
  // botUsername: for t.me links (e.g. inviting friends through the bot).
  res.status(200).json({ success: true, data: { ...telegramAuth.getTelegramConfig(), botUsername: getBotUsername() } });
};

// @route   POST /api/auth/telegram/url
// @access  Public — returns the Telegram authorization URL to send the browser to.
export const telegramLoginUrl = asyncHandler(async (req, res) => {
  const { state, codeChallenge } = req.body || {};
  const data = telegramAuth.getTelegramLoginUrl({ state, codeChallenge, requestOrigin: req.get('origin') });
  res.status(200).json({ success: true, data });
});

// @route   POST /api/auth/telegram/callback
// @access  Public — finishes the login with the code Telegram returned.
export const telegramCallback = asyncHandler(async (req, res) => {
  const { code, codeVerifier, redirectUri, referralCode } = req.body || {};
  const { user, token, isNew } = await telegramAuth.completeTelegramLogin({ code, codeVerifier, redirectUri, referralCode });
  res.status(isNew ? 201 : 200).json({ success: true, data: { user, token, isNew } });
});

// @route   POST /api/auth/telegram/webapp
// @access  Public — signs in from inside the Telegram Mini App (launch data).
export const telegramWebAppLogin = asyncHandler(async (req, res) => {
  const { initData, referralCode } = req.body || {};
  const { user, token, isNew } = await telegramAuth.completeWebAppLogin({ initData, referralCode });
  res.status(isNew ? 201 : 200).json({ success: true, data: { user, token, isNew } });
});
