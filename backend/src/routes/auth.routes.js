import { Router } from 'express';
import {
  register, login, getMe,
  forgotPasswordHandler, resetPasswordHandler,
  telegramConfig, telegramLoginUrl, telegramCallback, telegramWebAppLogin,
} from '../controllers/auth.controller.js';
import {
  registerValidator, loginValidator,
  forgotPasswordValidator, resetPasswordValidator,
} from '../validators/auth.validator.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { protect } from '../middleware/auth.middleware.js';
import { authLimiter, passwordResetLimiter, telegramLoginLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/register', authLimiter, registerValidator, validateRequest, register);
router.post('/login', authLimiter, loginValidator, validateRequest, login);
router.get('/me', protect, getMe);

// Log in with Telegram (OpenID Connect)
router.get('/telegram/config', telegramConfig);
router.post('/telegram/url', telegramLoginUrl);
router.post('/telegram/callback', telegramLoginLimiter, telegramCallback);
router.post('/telegram/webapp', telegramLoginLimiter, telegramWebAppLogin);

router.post('/forgot-password', passwordResetLimiter, forgotPasswordValidator, validateRequest, forgotPasswordHandler);
router.post('/reset-password', passwordResetLimiter, resetPasswordValidator, validateRequest, resetPasswordHandler);

export default router;