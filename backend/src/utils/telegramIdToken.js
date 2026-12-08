import crypto from 'crypto';

/**
 * Verifies an OpenID Connect id_token issued by "Log in with Telegram".
 * Keys come from Telegram's JWKS endpoint (cached for an hour, refetched
 * when a token is signed with a key we haven't seen yet).
 * Docs: https://core.telegram.org/bots/telegram-login
 */

export const TELEGRAM_ISSUER = 'https://oauth.telegram.org';
export const TELEGRAM_JWKS_URL = 'https://oauth.telegram.org/.well-known/jwks.json';
const JWKS_TTL_MS = 60 * 60 * 1000;
const CLOCK_SKEW_SECONDS = 60;

// Signature algorithms Telegram can use that carry the profile claims.
const ALGORITHMS = {
  RS256: { hash: 'sha256' },
  ES256: { hash: 'sha256', dsaEncoding: 'ieee-p1363' },
};

let jwksCache = { keys: null, fetchedAt: 0 };

/** For tests. */
export const resetJwksCache = () => { jwksCache = { keys: null, fetchedAt: 0 }; };

const fetchKeys = async (force = false) => {
  if (!force && jwksCache.keys && Date.now() - jwksCache.fetchedAt < JWKS_TTL_MS) return jwksCache.keys;
  const res = await fetch(TELEGRAM_JWKS_URL, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Telegram JWKS request failed: HTTP ${res.status}`);
  const { keys } = await res.json();
  if (!Array.isArray(keys)) throw new Error('Telegram JWKS response has no keys');
  jwksCache = { keys, fetchedAt: Date.now() };
  return keys;
};

const decodePart = (part) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

export class InvalidIdTokenError extends Error {}

const fail = (reason) => { throw new InvalidIdTokenError(reason); };

const pickKeys = (keys, header) =>
  header.kid ? keys.filter((k) => k.kid === header.kid) : keys.filter((k) => !k.use || k.use === 'sig');

/**
 * Returns the token's claims, or throws InvalidIdTokenError.
 * `audience` is the bot id (TELEGRAM_CLIENT_ID).
 */
export const verifyTelegramIdToken = async (idToken, { audience, now = Date.now() }) => {
  const parts = typeof idToken === 'string' ? idToken.split('.') : [];
  if (parts.length !== 3) fail('malformed token');
  const [headerB64, payloadB64, signatureB64] = parts;

  let header;
  let claims;
  try {
    header = decodePart(headerB64);
    claims = decodePart(payloadB64);
  } catch {
    fail('malformed token');
  }

  const algorithm = ALGORITHMS[header.alg];
  if (!algorithm) fail(`unsupported algorithm ${header.alg}`);

  let candidates = pickKeys(await fetchKeys(), header);
  if (candidates.length === 0) candidates = pickKeys(await fetchKeys(true), header);
  if (candidates.length === 0) fail('unknown signing key');

  const signed = Buffer.from(`${headerB64}.${payloadB64}`);
  const signature = Buffer.from(signatureB64, 'base64url');
  const valid = candidates.some((jwk) => {
    try {
      const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
      return crypto.verify(algorithm.hash, signed, algorithm.dsaEncoding ? { key, dsaEncoding: algorithm.dsaEncoding } : key, signature);
    } catch {
      return false;
    }
  });
  if (!valid) fail('bad signature');

  if (claims.iss !== TELEGRAM_ISSUER) fail('wrong issuer');
  const audiences = (Array.isArray(claims.aud) ? claims.aud : [claims.aud]).map(String);
  if (!audiences.includes(String(audience))) fail('wrong audience');
  const nowSeconds = Math.floor(now / 1000);
  if (typeof claims.exp !== 'number' || claims.exp < nowSeconds - CLOCK_SKEW_SECONDS) fail('expired');
  if (typeof claims.iat === 'number' && claims.iat > nowSeconds + CLOCK_SKEW_SECONDS) fail('issued in the future');

  return claims;
};
