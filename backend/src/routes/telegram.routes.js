import { Router } from 'express';
import { telegramWebhook, runJobs } from '../controllers/telegram.controller.js';

// The Telegram bot's webhook and the daily-jobs trigger.
// Mounted before the general API rate limit: Telegram may send many updates.
const router = Router();

router.post('/webhook', telegramWebhook);
router.post('/jobs/run', runJobs);

export default router;
