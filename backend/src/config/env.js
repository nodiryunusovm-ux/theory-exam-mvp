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
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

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

  // Email (SMTP) — works with Gmail App Password or Resend SMTP
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: parseInt(process.env.SMTP_PORT || '465'),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || '',
};
