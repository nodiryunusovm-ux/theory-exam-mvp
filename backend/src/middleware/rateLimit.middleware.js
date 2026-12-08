import rateLimit from 'express-rate-limit';

/**
 * Strict limiter for login/register — the most brute-force-sensitive
 * endpoints. 10 attempts per 15 minutes per IP.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please try again in 15 minutes.',
  },
  // Skip counting successful requests toward the limit for login,
  // so a legitimate user who mistypes once isn't punished forever.
  skipSuccessfulRequests: true,
});

/**
 * Looser limiter for password reset requests — prevents email-bombing
 * a single address, but allows more attempts than login since a user
 * might legitimately retry after not receiving the email.
 */
export const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many password reset requests. Please try again in 15 minutes.',
  },
});

/**
 * General-purpose limiter for all other API routes — a much higher
 * ceiling, just to blunt abusive scripting/scraping.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  // Payment providers' servers must never be throttled.
  skip: (req) => /^\/payment\/(payme|click)\/webhook\/?$/.test(req.path),
  message: {
    success: false,
    message: 'Too many requests. Please slow down.',
  },
});
/**
 * Demo test for visitors without an account: one start plus one check per
 * question, so this allows roughly ten demo runs per 15 minutes per IP.
 */
export const demoLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again in a few minutes.',
  },
});

/**
 * Finishing a Telegram login. Looser than authLimiter: there is no password
 * to guess (Telegram vouches for the user), and many mobile users share one
 * carrier IP.
 */
export const telegramLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please try again in a few minutes.',
  },
});
