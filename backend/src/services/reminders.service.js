import { User } from '../models/User.model.js';
import { TestAttempt } from '../models/TestAttempt.model.js';
import { JobRun } from '../models/JobRun.model.js';
import { env } from '../config/env.js';
import { botEnabled, sendMessage, textsFor, TelegramApiError } from './telegramBot.service.js';

/**
 * Daily streak reminder from the Telegram bot: "you haven't solved a test
 * today, your N-day streak will burn". Sent once a day, at REMINDER_HOUR
 * Tashkent time, to users whose last test was yesterday.
 *
 * Render's free plan sleeps when idle, so besides the in-process check the
 * job can be triggered from outside (POST /api/telegram/jobs/run).
 */

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000; // UTC+5, no daylight saving
const JOB_NAME = 'streak-reminder';
const SEND_GAP_MS = 50; // stay well under Telegram's ~30 messages/second

/** Calendar day and hour in Tashkent. */
export const tashkentClock = (now = new Date()) => {
  const local = new Date(now.getTime() + TASHKENT_OFFSET_MS);
  return { day: local.toISOString().slice(0, 10), hour: local.getUTCHours() };
};

// Same day boundary as the streak itself (see submitTest in test.service.js).
const startOfDay = (date) => { const d = new Date(date); d.setHours(0, 0, 0, 0); return d; };

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Claims today's run; false if it already ran (or is running) today. */
const claimRun = async (day) => {
  if (await JobRun.findOne({ name: JOB_NAME, day })) return false;
  try {
    await JobRun.create({ name: JOB_NAME, day });
    return true;
  } catch (err) {
    if (err?.code === 11000) return false; // another instance claimed it first
    throw err;
  }
};

/** Users whose streak is alive but who haven't solved a test today. */
export const findStreaksAtRisk = async (now = new Date()) => {
  const users = await User.find({ telegramCanMessage: true, telegramId: { $exists: true }, streak: { $gt: 0 } })
    .select('_id telegramId telegramLang streak').lean();
  if (users.length === 0) return [];

  const today = startOfDay(now);
  const yesterday = new Date(today.getTime() - 86400000);
  const attempts = await TestAttempt.find({
    user: { $in: users.map((u) => u._id) },
    status: 'completed',
    completedAt: { $gte: yesterday },
  }).select('user completedAt').lean();

  const lastByUser = new Map();
  for (const a of attempts) {
    const key = String(a.user);
    const at = new Date(a.completedAt);
    if (!lastByUser.has(key) || at > lastByUser.get(key)) lastByUser.set(key, at);
  }
  // At risk: the last test was yesterday (none today). No test since
  // yesterday means the streak is already broken — no nagging then.
  return users.filter((u) => {
    const last = lastByUser.get(String(u._id));
    return last && last < today;
  });
};

export const runStreakReminders = async ({ now = new Date(), force = false } = {}) => {
  if (!botEnabled()) return { skipped: 'bot not configured' };
  const { day, hour } = tashkentClock(now);
  if (!force && hour < env.reminderHour) return { skipped: 'too early' };
  if (!(await claimRun(day))) return { skipped: 'already ran today' };

  const users = await findStreaksAtRisk(now);
  const result = { day, candidates: users.length, sent: 0, blocked: 0, failed: 0 };
  for (const u of users) {
    const lang = u.telegramLang || 'uz';
    try {
      await sendMessage(u.telegramId, textsFor(lang).streak(u.streak), lang);
      result.sent++;
    } catch (err) {
      if (err instanceof TelegramApiError && err.errorCode === 403) {
        // The user blocked the bot: stop writing to them.
        result.blocked++;
        await User.updateOne({ _id: u._id }, { $set: { telegramCanMessage: false } });
      } else if (err instanceof TelegramApiError && err.errorCode === 429 && err.retryAfter) {
        await sleep(err.retryAfter * 1000);
        try {
          await sendMessage(u.telegramId, textsFor(lang).streak(u.streak), lang);
          result.sent++;
        } catch { result.failed++; }
      } else {
        result.failed++;
      }
    }
    await sleep(SEND_GAP_MS);
  }

  await JobRun.updateOne({ name: JOB_NAME, day }, { $set: { finishedAt: new Date(), result } });
  // eslint-disable-next-line no-console
  console.log(`🔔 Streak reminders ${day}: ${JSON.stringify(result)}`);
  return result;
};

let timer = null;

/** Checks every 10 minutes while the server is awake. */
export const startReminderScheduler = () => {
  if (!botEnabled() || timer) return;
  const tick = () => runStreakReminders().catch((err) => {
    // eslint-disable-next-line no-console
    console.error(`⚠️  Streak reminders failed: ${err.message}`);
  });
  timer = setInterval(tick, 10 * 60 * 1000);
  timer.unref?.();
  setTimeout(tick, 30 * 1000).unref?.();
};
