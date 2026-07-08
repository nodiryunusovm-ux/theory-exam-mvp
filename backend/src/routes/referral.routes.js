import { Router } from 'express';
import { getMyCode, getStats } from '../controllers/referral.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/my-code', protect, getMyCode);
router.get('/stats', protect, getStats);

export default router;
