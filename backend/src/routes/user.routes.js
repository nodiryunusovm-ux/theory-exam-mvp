import { Router } from 'express';
import { getDashboard } from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/dashboard', protect, getDashboard);

export default router;
