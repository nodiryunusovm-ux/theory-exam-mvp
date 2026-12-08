import { asyncHandler } from '../utils/asyncHandler.js';
import { env } from '../config/env.js';
import { handleUpdate, isValidWebhookSecret } from '../services/telegramBot.service.js';
import { runStreakReminders } from '../services/reminders.service.js';

// @route   POST /api/telegram/webhook
// @access  Telegram only (secret header)
export const telegramWebhook = asyncHandler(async (req, res) => {
  if (!isValidWebhookSecret(req.get('x-telegram-bot-api-secret-token'))) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  await handleUpdate(req.body);
  // Always 200: otherwise Telegram keeps re-sending the same update.
  res.status(200).json({ ok: true });
});

// @route   POST /api/telegram/jobs/run
// @access  Outside scheduler with the X-Cron-Secret header (CRON_SECRET)
// Runs today's daily jobs if they are due and haven't run yet.
export const runJobs = asyncHandler(async (req, res) => {
  const given = req.get('x-cron-secret') || '';
  if (!env.cronSecret || given.length !== env.cronSecret.length || given !== env.cronSecret) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  const reminders = await runStreakReminders();
  res.status(200).json({ success: true, data: { reminders } });
});
