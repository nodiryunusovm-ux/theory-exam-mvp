import { Router } from 'express';
import {
  createBattle,
  getBattleByCode,
  joinBattle,
  getBattleQuestions,
  submitBattle,
  getMyBattles,
  getLeaderboard,
} from '../controllers/battle.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/leaderboard', protect, getLeaderboard);
router.get('/', protect, getMyBattles);
router.post('/', protect, createBattle);
router.get('/code/:code', protect, getBattleByCode);
router.post('/join/:code', protect, joinBattle);
router.get('/:id/questions', protect, getBattleQuestions);
router.post('/:id/submit', protect, submitBattle);

export default router;
