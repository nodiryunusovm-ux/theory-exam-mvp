import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralized environment configuration.
 * Fail fast at boot if anything critical is missing — this avoids
 * confusing runtime errors later (e.g. "jwt malformed" because
 * JWT_SECRET was undefined).
 */
const requiredVars = ['MONGO_URI', 'JWT_SECRET'];

const missing = requiredVars.filter((key) => !process.env[key]);

if (missing.length > 0) {
  // eslint-disable-next-line no-console
  console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
  console.error('   Did you copy .env.example to .env and fill it in?');
  process.exit(1);
}

// Site addresses allowed to call the API (CORS):
// - CLIENT_URL: one or more addresses, comma-separated (e.g. your domain);
// - SITE_HOST: the hosting address as a bare host name, filled in by
//   render.yaml (e.g. "tezzprava.onrender.com").
// The first address is used in links (password reset, payment return).
const clientUrls = [
  ...(process.env.CLIENT_URL || '').split(','),
  ...(process.env.SITE_HOST ? [`https://${process.env.SITE_HOST}`] : []),
]
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean)
  .filter((u, i, all) => all.indexOf(u) === i);
if (clientUrls.length === 0) clientUrls.push('http://localhost:5173');

function parseTrustProxy(value, nodeEnv) {
  if (value === undefined || value === '') return nodeEnv === 'production' ? 1 : false;
  if (value === 'false' || value === '0') return false;
  if (value === 'true') return true;
  const n = Number(value);
  return Number.isInteger(n) ? n : value; // e.g. "loopback" or an IP list
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 5000,
  // Trimmed: a stray space or line break pasted with the value breaks the login.
  mongoUri: process.env.MONGO_URI.trim(),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: clientUrls[0],
  clientUrls,

  // Creates (or promotes) this admin account on start, if both are set.
  // The password is used only when the account is first created.
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  adminName: process.env.ADMIN_NAME || 'Admin',

  // Number of proxy hops to trust for the client IP (0/false = none).
  // Defaults to 1 in production, which fits most hosting platforms.
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY, process.env.NODE_ENV),

  // Payme
  paymeId: process.env.PAYME_ID || '',
  paymeKey: process.env.PAYME_KEY || '',
  paymeEnv: process.env.PAYME_ENV || 'test',
  premiumPriceTiyin: parseInt(process.env.PREMIUM_PRICE_TIYIN || '6237500'),

  // Click
  clickServiceId: process.env.CLICK_SERVICE_ID || '',
  clickMerchantId: process.env.CLICK_MERCHANT_ID || '',
  clickSecretKey: process.env.CLICK_SECRET_KEY || '',
  premiumPriceUzs: parseInt(process.env.PREMIUM_PRICE_UZS || '62375'),

  // A provider is offered on the site only when all its keys are set.
  paymeEnabled: Boolean(process.env.PAYME_ID && process.env.PAYME_KEY),
  clickEnabled: Boolean(
    process.env.CLICK_SERVICE_ID && process.env.CLICK_MERCHANT_ID && process.env.CLICK_SECRET_KEY
  ),

  // "Log in with Telegram" (OpenID Connect). From @BotFather → your bot →
  // Login Widget: Client ID (the bot's numeric id) and Client Secret.
  // The button appears on the site only when both are set.
  telegramClientId: (process.env.TELEGRAM_CLIENT_ID || '').trim(),
  telegramClientSecret: (process.env.TELEGRAM_CLIENT_SECRET || '').trim(),
  telegramEnabled: Boolean(
    (process.env.TELEGRAM_CLIENT_ID || '').trim() && (process.env.TELEGRAM_CLIENT_SECRET || '').trim()
  ),
  // Optional: the bot token. Mini App sign-in works without it (Telegram's
  // signature is checked with the bot id); if set, older hash-only launch
  // data is accepted too.
  telegramBotToken: (process.env.TELEGRAM_BOT_TOKEN || '').trim(),
  // Public address of this API, for the bot's webhook. Render sets
  // RENDER_EXTERNAL_URL itself; API_PUBLIC_URL overrides it elsewhere.
  apiPublicUrl: (process.env.API_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, ''),
  // Daily streak reminder from the bot: hour in Tashkent time (0–23).
  reminderHour: (() => {
    const h = parseInt(process.env.REMINDER_HOUR ?? '', 10);
    return Number.isInteger(h) && h >= 0 && h <= 23 ? h : 19;
  })(),
  // Optional: lets an outside scheduler trigger the daily jobs
  // (POST /api/telegram/jobs/run with header X-Cron-Secret).
  cronSecret: (process.env.CRON_SECRET || '').trim(),

  // Media storage — Cloudflare R2 (S3-compatible). When all are set, uploaded
  // images and videos go to the bucket and are served from MEDIA_PUBLIC_URL;
  // otherwise they stay on the server's disk (fine locally, lost on Render
  // restarts).
  r2AccountId: (process.env.R2_ACCOUNT_ID || '').trim(),
  r2AccessKeyId: (process.env.R2_ACCESS_KEY_ID || '').trim(),
  r2SecretAccessKey: (process.env.R2_SECRET_ACCESS_KEY || '').trim(),
  r2Bucket: (process.env.R2_BUCKET || '').trim(),
  // Override for EU-jurisdiction buckets (https://<account>.eu.r2.cloudflarestorage.com).
  r2Endpoint: (process.env.R2_ENDPOINT || '').trim().replace(/\/+$/, ''),
  mediaPublicUrl: (process.env.MEDIA_PUBLIC_URL || '').trim().replace(/\/+$/, ''),

  // Email (SMTP) — works with Gmail App Password or Resend SMTP
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: parseInt(process.env.SMTP_PORT || '465'),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || '',
};
