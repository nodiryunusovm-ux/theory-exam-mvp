import crypto from 'crypto';
import { User } from '../models/User.model.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { generateToken } from '../utils/generateToken.js';
import { seal, unseal } from '../utils/sealedToken.js';
import { verifyTelegramIdToken, InvalidIdTokenError } from '../utils/telegramIdToken.js';
import { applyReferralCode } from './referral.service.js';

/**
 * "Log in with Telegram" — OpenID Connect Authorization Code flow with PKCE.
 *
 *  1. The site asks for a login URL, sending a random `binding` it keeps in
 *     sessionStorage. The PKCE verifier, the return address and a hash of
 *     the binding go into an encrypted `state` (nothing stored server-side).
 *  2. Telegram sends the visitor back to <site>/auth/telegram?code&state.
 *  3. The site posts code + state + binding here. The binding must match,
 *     so a login started in one browser can't be finished in another.
 *  4. We exchange the code for an id_token, verify it, and sign the user in
 *     (creating the account on first login).
 */

export const TELEGRAM_AUTH_URL = 'https://oauth.telegram.org/auth';
export const TELEGRAM_TOKEN_URL = 'https://oauth.telegram.org/token';
export const TELEGRAM_CALLBACK_PATH = '/auth/telegram';
const STATE_TTL_SECONDS = 10 * 60;

const sha256 = (value) => crypto.createHash('sha256').update(value).digest();
const sha256Hex = (value) => sha256(value).toString('hex');

const ensureEnabled = () => {
  if (!env.telegramEnabled) {
    throw new ApiError(503, 'Telegram login is not configured', [], 'TELEGRAM_DISABLED');
  }
};

const isValidBinding = (binding) => typeof binding === 'string' && /^[A-Za-z0-9_-]{32,128}$/.test(binding);

/** The site origin to return to: the request's own, if it's one of ours. */
const siteOrigin = (requestOrigin) => {
  const origin = String(requestOrigin || '').replace(/\/+$/, '');
  return env.clientUrls.includes(origin) ? origin : env.clientUrl;
};

export const getTelegramConfig = () => ({ enabled: env.telegramEnabled });

export const getTelegramLoginUrl = ({ binding, requestOrigin, referralCode }) => {
  ensureEnabled();
  if (!isValidBinding(binding)) throw new ApiError(400, 'Invalid login request');

  const redirectUri = `${siteOrigin(requestOrigin)}${TELEGRAM_CALLBACK_PATH}`;
  const codeVerifier = crypto.randomBytes(48).toString('base64url');
  const codeChallenge = sha256(codeVerifier).toString('base64url');
  const ref = typeof referralCode === 'string' && /^[A-Za-z0-9_-]{1,32}$/.test(referralCode) ? referralCode : undefined;

  const state = seal({ v: codeVerifier, b: sha256Hex(binding), r: redirectUri, ...(ref && { ref }) }, STATE_TTL_SECONDS);

  const params = new URLSearchParams({
    client_id: env.telegramClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  return { url: `${TELEGRAM_AUTH_URL}?${params}` };
};

const exchangeCode = async ({ code, redirectUri, codeVerifier }) => {
  const basic = Buffer.from(`${env.telegramClientId}:${env.telegramClientSecret}`).toString('base64');
  let res;
  let data = {};
  try {
    res = await fetch(TELEGRAM_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basic}` },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: env.telegramClientId,
        code_verifier: codeVerifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    data = await res.json().catch(() => ({}));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`Telegram token request failed: ${err.message}`);
    throw new ApiError(502, 'Telegram did not respond. Please try again.', [], 'TELEGRAM_AUTH_FAILED');
  }
  if (!res.ok || typeof data.id_token !== 'string') {
    // eslint-disable-next-line no-console
    console.error(`Telegram token exchange rejected: HTTP ${res.status} ${data.error || ''} ${data.error_description || ''}`.trim());
    throw new ApiError(401, 'Telegram login failed. Please try again.', [], 'TELEGRAM_AUTH_FAILED');
  }
  return data.id_token;
};

/** A display name that fits the User model (2–60 characters). */
export const nameFromClaims = (claims) => {
  const candidates = [
    claims.name,
    [claims.given_name, claims.family_name].filter(Boolean).join(' '),
    claims.preferred_username,
  ];
  for (const c of candidates) {
    const name = String(c || '').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
    if (name.length >= 2) return name;
  }
  return 'Haydovchi';
};

export const completeTelegramLogin = async ({ code, state, binding }) => {
  ensureEnabled();
  const data = unseal(state);
  if (!data?.v || !isValidBinding(binding) || data.b !== sha256Hex(binding)) {
    throw new ApiError(400, 'This login link has expired or was opened in another browser. Please try again.', [], 'TELEGRAM_STATE_INVALID');
  }
  if (typeof code !== 'string' || code.length === 0 || code.length > 2048) {
    throw new ApiError(400, 'Invalid login request');
  }

  const idToken = await exchangeCode({ code, redirectUri: data.r, codeVerifier: data.v });

  let claims;
  try {
    claims = await verifyTelegramIdToken(idToken, { audience: env.telegramClientId });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`Telegram id_token rejected: ${err.message}`);
    if (err instanceof InvalidIdTokenError) {
      throw new ApiError(401, 'Telegram login failed. Please try again.', [], 'TELEGRAM_AUTH_FAILED');
    }
    throw new ApiError(502, 'Could not verify the Telegram login. Please try again.', [], 'TELEGRAM_AUTH_FAILED');
  }

  const telegramId = String(claims.id ?? claims.sub ?? '');
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(telegramId)) {
    throw new ApiError(401, 'Telegram login failed. Please try again.', [], 'TELEGRAM_AUTH_FAILED');
  }
  const profile = {
    telegramUsername: typeof claims.preferred_username === 'string' ? claims.preferred_username.slice(0, 64) : null,
    avatarUrl: typeof claims.picture === 'string' && /^https:\/\//.test(claims.picture) ? claims.picture.slice(0, 500) : null,
  };

  let user = await User.findOne({ telegramId });
  let isNew = false;
  if (user) {
    await User.updateOne({ _id: user._id }, { $set: profile });
    user = await User.findById(user._id);
  } else {
    // Email and password are left out on purpose (not null): sparse unique index.
    try {
      user = await User.create({ name: nameFromClaims(claims), telegramId, ...profile });
    } catch (err) {
      // Two logins of the same new user at once: the other one created it.
      if (err?.code !== 11000) throw err;
      user = await User.findOne({ telegramId });
      if (!user) throw err;
    }
    isNew = true;
    if (data.ref) {
      try {
        await applyReferralCode(user._id, data.ref);
        user = (await User.findById(user._id)) || user;
      } catch {
        // an unknown referral code never blocks sign-up
      }
    }
  }

  return { user, token: generateToken(user._id), isNew };
};
