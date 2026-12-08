import crypto from 'crypto';

/**
 * Validates `Telegram.WebApp.initData` — the launch data Telegram gives a
 * Mini App — so the server can trust who the user is.
 * Docs: https://core.telegram.org/bots/webapps#validating-data-for-third-party-use
 *
 * Primary check: the Ed25519 `signature`, verified with Telegram's public key
 * and the bot id only (no bot token needed). If TELEGRAM_BOT_TOKEN is set, the
 * older HMAC `hash` is accepted as well.
 */

// Telegram's Ed25519 public keys (hex) for Mini App launch data.
export const TELEGRAM_WEBAPP_PUBLIC_KEYS = {
  production: 'e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d',
  test: '40055058a4ee38156a06562e52eece92a771bcd8346a8c4615cb7376eddf72ec',
};

const ed25519Key = (hex) => crypto.createPublicKey({
  key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(hex, 'hex').toString('base64url') },
  format: 'jwk',
});

export class InvalidInitDataError extends Error {}
const fail = (reason) => { throw new InvalidInitDataError(reason); };

const fieldLines = (params) => [...params.entries()]
  .filter(([key]) => key !== 'hash' && key !== 'signature')
  .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  .map(([key, value]) => `${key}=${value}`)
  .join('\n');

const safeEqualHex = (a, b) => {
  const x = Buffer.from(String(a), 'hex');
  const y = Buffer.from(String(b), 'hex');
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};

/**
 * Returns { user, authDate, startParam } or throws InvalidInitDataError.
 *   botId     — numeric bot id (TELEGRAM_CLIENT_ID)
 *   botToken  — optional, enables the HMAC fallback
 *   maxAgeSeconds — how old the launch data may be
 *   publicKeyHex  — override for tests / Telegram's test environment
 */
export const verifyInitData = (initData, {
  botId, botToken = '', maxAgeSeconds = 24 * 60 * 60, now = Date.now(),
  publicKeyHex = TELEGRAM_WEBAPP_PUBLIC_KEYS.production,
}) => {
  if (typeof initData !== 'string' || initData.length === 0 || initData.length > 8192) fail('missing init data');
  const params = new URLSearchParams(initData);
  const lines = fieldLines(params);

  let verified = false;
  const signature = params.get('signature');
  if (signature && botId) {
    try {
      verified = crypto.verify(
        null,
        Buffer.from(`${botId}:WebAppData\n${lines}`),
        ed25519Key(publicKeyHex),
        Buffer.from(signature, 'base64url'),
      );
    } catch {
      verified = false;
    }
  }
  const hash = params.get('hash');
  if (!verified && hash && botToken) {
    const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    verified = safeEqualHex(crypto.createHmac('sha256', secret).update(lines).digest('hex'), hash);
  }
  if (!verified) fail('bad signature');

  const authDate = Number(params.get('auth_date'));
  const nowSeconds = Math.floor(now / 1000);
  if (!Number.isFinite(authDate) || authDate <= 0) fail('no auth_date');
  if (nowSeconds - authDate > maxAgeSeconds) fail('expired');
  if (authDate - nowSeconds > 60) fail('auth_date in the future');

  let user;
  try {
    user = JSON.parse(params.get('user') || 'null');
  } catch {
    fail('bad user');
  }
  if (!user || (typeof user.id !== 'number' && typeof user.id !== 'string')) fail('no user');

  return { user, authDate, startParam: params.get('start_param') || null };
};
