import { Router } from 'express';
import { startTest, startMistakesTest, submitTest, getHistory, getResult } from '../controllers/test.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/start', protect, startTest);
router.post('/mistakes/start', protect, startMistakesTest);
router.post('/:id/submit', protect, submitTest);
router.get('/history', protect, getHistory);
router.get('/:id/result', protect, getResult);

export default router;
