import crypto from 'crypto';
import { User } from '../models/User.model.js';
import { env } from '../config/env.js';
import { signInTelegramUser, nameFromClaims } from './telegramAuth.service.js';

/**
 * The tezzPrava Telegram bot: answers /start with a button that opens the
 * Mini App, handles /stop, and sends messages (e.g. streak reminders).
 * Telegram delivers updates to POST /api/telegram/webhook.
 * Everything here is inactive until TELEGRAM_BOT_TOKEN is set.
 */

const API_BASE = 'https://api.telegram.org';

export const botEnabled = () => Boolean(env.telegramBotToken);

/** Mini App address the bot's buttons open. */
export const miniAppUrl = () => `${env.clientUrl}/tg`;

/**
 * Secret Telegram sends back in X-Telegram-Bot-Api-Secret-Token with every
 * update, so nobody else can post fake updates. Derived from the bot token.
 */
export const webhookSecret = () =>
  crypto.createHash('sha256').update(`tezzprava-webhook:${env.telegramBotToken}`).digest('hex');

export const isValidWebhookSecret = (header) => {
  if (!botEnabled() || typeof header !== 'string') return false;
  const a = Buffer.from(header);
  const b = Buffer.from(webhookSecret());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export class TelegramApiError extends Error {
  constructor(method, data) {
    super(`Telegram ${method}: ${data?.error_code || ''} ${data?.description || 'request failed'}`.trim());
    this.errorCode = data?.error_code;
    this.retryAfter = data?.parameters?.retry_after;
  }
}

/** Calls a Bot API method and returns its result. */
export const botApi = async (method, payload = {}) => {
  const res = await fetch(`${API_BASE}/bot${env.telegramBotToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new TelegramApiError(method, data);
  return data.result;
};

// ── Texts ────────────────────────────────────────────────────────────────

const TEXTS = {
  uz: {
    open: '🚦 Ochish',
    welcome: (name) => `Assalomu alaykum, ${name}! 👋\n\ntezzPrava — haydovchilik nazariy imtihoniga tayyorgarlik: mavzular bo'yicha testlar, imtihon simulyatsiyasi va har bir xato uchun tushuntirish.\n\nBoshlash uchun pastdagi tugmani bosing.`,
    stopped: "🔕 Eslatmalar o'chirildi. Qayta yoqish uchun /start ni bosing.",
    help: "tezzPrava ilovasini ochish uchun pastdagi tugmani bosing.\n\n/start — ilovani ochish va eslatmalarni yoqish\n/stop — eslatmalarni o'chirish",
    streak: (n) => `🔥 Seriyangiz: ${n} kun!\n\nBugun hali test yechmadingiz. Bitta test yeching — aks holda seriya yonib ketadi.`,
  },
  ru: {
    open: '🚦 Открыть',
    welcome: (name) => `Здравствуйте, ${name}! 👋\n\ntezzPrava — подготовка к теоретическому экзамену на права: тесты по темам, симуляция экзамена и объяснение каждой ошибки.\n\nНажмите кнопку ниже, чтобы начать.`,
    stopped: '🔕 Напоминания выключены. Чтобы включить снова, нажмите /start.',
    help: 'Нажмите кнопку ниже, чтобы открыть tezzPrava.\n\n/start — открыть приложение и включить напоминания\n/stop — выключить напоминания',
    streak: (n) => `🔥 Ваша серия: ${n} дн.!\n\nСегодня вы ещё не решали тест. Решите один — иначе серия сгорит.`,
  },
};

export const langOf = (code) => (String(code || '').toLowerCase().startsWith('ru') ? 'ru' : 'uz');
export const textsFor = (lang) => TEXTS[lang] || TEXTS.uz;

const openButton = (lang) => ({
  inline_keyboard: [[{ text: textsFor(lang).open, web_app: { url: miniAppUrl() } }]],
});

export const sendMessage = (chatId, text, lang) =>
  botApi('sendMessage', { chat_id: chatId, text, reply_markup: openButton(lang) });

// ── Updates ──────────────────────────────────────────────────────────────

const REFERRAL_RE = /^[A-Za-z0-9_-]{1,32}$/;

const handleCommand = async (message) => {
  const from = message.from;
  if (!from || from.is_bot || message.chat?.type !== 'private') return;
  const [command, payload] = String(message.text || '').trim().split(/\s+/, 2);
  const cmd = command.toLowerCase().replace(/@.*$/, '');
  const lang = langOf(from.language_code);
  const t = textsFor(lang);
  const telegramId = String(from.id);

  if (cmd === '/start') {
    // Create the account right away (as the Mini App would), so reminders
    // can reach the user; a deep-link payload is a friend's referral code.
    const { user } = await signInTelegramUser({
      telegramId,
      name: nameFromClaims({ given_name: from.first_name, family_name: from.last_name, preferred_username: from.username }),
      username: from.username,
      referralCode: payload && REFERRAL_RE.test(payload) ? payload : undefined,
    });
    await User.updateOne({ _id: user._id }, { $set: { telegramCanMessage: true, telegramLang: lang } });
    await sendMessage(message.chat.id, t.welcome(user.name), lang);
    return;
  }

  if (cmd === '/stop') {
    await User.updateOne({ telegramId }, { $set: { telegramCanMessage: false } });
    await sendMessage(message.chat.id, t.stopped, lang);
    return;
  }

  await sendMessage(message.chat.id, t.help, lang);
};

/** Handles one update from Telegram. Never throws (errors are logged). */
export const handleUpdate = async (update) => {
  try {
    if (update?.message?.text) {
      await handleCommand(update.message);
    } else if (update?.my_chat_member) {
      // The user blocked (kicked) or unblocked the bot.
      const { from, new_chat_member: member, chat } = update.my_chat_member;
      if (chat?.type === 'private' && from && member) {
        const canMessage = member.status === 'member';
        await User.updateOne({ telegramId: String(from.id) }, { $set: { telegramCanMessage: canMessage } });
      }
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`Telegram bot update failed: ${err.message}`);
  }
};

// ── Startup ──────────────────────────────────────────────────────────────

let botUsername = null;
export const getBotUsername = () => botUsername;

/**
 * Points Telegram at our webhook and sets the bot's commands and menu button.
 * Runs on every start; safe to repeat. Failures are logged, never fatal.
 */
export const setupBot = async () => {
  if (!botEnabled()) return;
  try {
    const me = await botApi('getMe');
    botUsername = me.username || null;

    if (env.apiPublicUrl) {
      await botApi('setWebhook', {
        url: `${env.apiPublicUrl}/api/telegram/webhook`,
        secret_token: webhookSecret(),
        allowed_updates: ['message', 'my_chat_member'],
      });
    } else {
      // eslint-disable-next-line no-console
      console.warn('⚠️  Telegram bot: API_PUBLIC_URL is not set, so the webhook was not registered.');
    }

    await botApi('setMyCommands', {
      commands: [
        { command: 'start', description: 'Ilovani ochish' },
        { command: 'stop', description: "Eslatmalarni o'chirish" },
      ],
    });
    await botApi('setMyCommands', {
      language_code: 'ru',
      commands: [
        { command: 'start', description: 'Открыть приложение' },
        { command: 'stop', description: 'Выключить напоминания' },
      ],
    });
    await botApi('setChatMenuButton', {
      menu_button: { type: 'web_app', text: 'Ochish', web_app: { url: miniAppUrl() } },
    });
    // eslint-disable-next-line no-console
    console.log(`🤖 Telegram bot @${botUsername} is set up`);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`⚠️  Telegram bot setup failed: ${err.message}`);
  }
};
