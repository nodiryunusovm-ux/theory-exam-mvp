import { Router } from 'express';
import { getDashboard, getProgress } from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/dashboard', protect, getDashboard);
router.get('/progress', protect, getProgress);

export default router;
