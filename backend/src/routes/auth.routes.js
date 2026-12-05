import { Router } from 'express';
import {
  register, login, getMe,
  forgotPasswordHandler, resetPasswordHandler,
} from '../controllers/auth.controller.js';
import {
  registerValidator, loginValidator,
  forgotPasswordValidator, resetPasswordValidator,
} from '../validators/auth.validator.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { protect } from '../middleware/auth.middleware.js';
import { authLimiter, passwordResetLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/register', authLimiter, registerValidator, validateRequest, register);
router.post('/login', authLimiter, loginValidator, validateRequest, login);
router.get('/me', protect, getMe);

router.post('/forgot-password', passwordResetLimiter, forgotPasswordValidator, validateRequest, forgotPasswordHandler);
router.post('/reset-password', passwordResetLimiter, resetPasswordValidator, validateRequest, resetPasswordHandler);

export default router;