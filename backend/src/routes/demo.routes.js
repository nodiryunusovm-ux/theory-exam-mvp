import { Router } from 'express';
import { getDemoInfo, startDemo, checkDemoAnswer } from '../controllers/demo.controller.js';
import { demoLimiter } from '../middleware/rateLimit.middleware.js';

// Public: the demo test for visitors without an account.
const router = Router();

router.get('/info', getDemoInfo);
router.post('/start', demoLimiter, startDemo);
router.post('/check', demoLimiter, checkDemoAnswer);

export default router;
