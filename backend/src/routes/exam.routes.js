import { Router } from 'express';
import {
  startExamController,
  submitExamController,
  getExamHistoryController,
} from '../controllers/exam.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { premiumOnly } from '../middleware/premium.middleware.js';

const router = Router();

// All exam routes require Premium subscription
router.post('/start', protect, premiumOnly, startExamController);
router.post('/:id/submit', protect, premiumOnly, submitExamController);
router.get('/history', protect, premiumOnly, getExamHistoryController);

export default router;
