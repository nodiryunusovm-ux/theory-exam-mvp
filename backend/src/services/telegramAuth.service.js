import { User } from '../models/User.model.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { generateToken } from '../utils/generateToken.js';
import { verifyTelegramIdToken, InvalidIdTokenError } from '../utils/telegramIdToken.js';
import { verifyInitData } from '../utils/telegramInitData.js';
import { applyReferralCode } from './referral.service.js';

/**
 * "Log in with Telegram" — OpenID Connect Authorization Code flow with PKCE.
 *
 *  1. The site makes a random `state` and a PKCE verifier, keeps both in
 *     sessionStorage and asks us for the Telegram URL (sending the state and
 *     the verifier's SHA-256 challenge). Telegram allows only a short state,
 *     so nothing else travels in it.
 *  2. Telegram sends the visitor back to <site>/auth/telegram?code&state.
 *     The site checks the state matches the one it kept (so a login started
 *     elsewhere can't be slipped in) and posts code + verifier here.
 *  3. We exchange the code (with our client secret and the verifier) for an
 *     id_token, verify it, and sign the user in, creating the account on the
 *     first login. Without the verifier an intercepted code is useless.
 */

export const TELEGRAM_AUTH_URL = 'https://oauth.telegram.org/auth';
export const TELEGRAM_TOKEN_URL = 'https://oauth.telegram.org/token';
export const TELEGRAM_CALLBACK_PATH = '/auth/telegram';
const STATE_RE = /^[A-Za-z0-9_-]{16,64}$/;
const CHALLENGE_RE = /^[A-Za-z0-9_-]{43}$/;
const VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/;
const REFERRAL_RE = /^[A-Za-z0-9_-]{1,32}$/;

const ensureEnabled = () => {
  if (!env.telegramEnabled) {
    throw new ApiError(503, 'Telegram login is not configured', [], 'TELEGRAM_DISABLED');
  }
};

const badRequest = () =>
  new ApiError(400, 'This login link has expired or was opened in another browser. Please try again.', [], 'TELEGRAM_STATE_INVALID');

/** The site origin to return to: the request's own, if it's one of ours. */
const siteOrigin = (requestOrigin) => {
  const origin = String(requestOrigin || '').replace(/\/+$/, '');
  return env.clientUrls.includes(origin) ? origin : env.clientUrl;
};

/** Return addresses we accept: <each site address>/auth/telegram. */
export const allowedRedirectUris = () => env.clientUrls.map((u) => `${u}${TELEGRAM_CALLBACK_PATH}`);

// enabled: the "Log in with Telegram" button; webApp: Mini App sign-in.
export const getTelegramConfig = () => ({ enabled: env.telegramEnabled, webApp: Boolean(env.telegramClientId) });

export const getTelegramLoginUrl = ({ state, codeChallenge, requestOrigin }) => {
  ensureEnabled();
  if (!STATE_RE.test(String(state || '')) || !CHALLENGE_RE.test(String(codeChallenge || ''))) {
    throw new ApiError(400, 'Invalid login request');
  }

  const redirectUri = `${siteOrigin(requestOrigin)}${TELEGRAM_CALLBACK_PATH}`;
  const params = new URLSearchParams({
    client_id: env.telegramClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  return { url: `${TELEGRAM_AUTH_URL}?${params}`, redirectUri };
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

export const completeTelegramLogin = async ({ code, codeVerifier, redirectUri, referralCode }) => {
  ensureEnabled();
  if (!VERIFIER_RE.test(String(codeVerifier || '')) || !allowedRedirectUris().includes(redirectUri)) {
    throw badRequest();
  }
  if (typeof code !== 'string' || code.length === 0 || code.length > 2048) {
    throw new ApiError(400, 'Invalid login request');
  }
  const ref = typeof referralCode === 'string' && REFERRAL_RE.test(referralCode) ? referralCode : null;

  const idToken = await exchangeCode({ code, redirectUri, codeVerifier });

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

  return signInTelegramUser({
    telegramId: String(claims.id ?? claims.sub ?? ''),
    name: nameFromClaims(claims),
    username: claims.preferred_username,
    avatarUrl: claims.picture,
    referralCode: ref,
  });
};

/**
 * Finds the account for a Telegram user, or creates it on the first login.
 * Shared by "Log in with Telegram" on the site and the Mini App.
 */
export const signInTelegramUser = async ({ telegramId, name, username, avatarUrl, referralCode }) => {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(telegramId)) {
    throw new ApiError(401, 'Telegram login failed. Please try again.', [], 'TELEGRAM_AUTH_FAILED');
  }
  const profile = {
    telegramUsername: typeof username === 'string' && username ? username.slice(0, 64) : null,
    avatarUrl: typeof avatarUrl === 'string' && /^https:\/\//.test(avatarUrl) ? avatarUrl.slice(0, 500) : null,
  };
  const ref = typeof referralCode === 'string' && REFERRAL_RE.test(referralCode) ? referralCode : null;

  let user = await User.findOne({ telegramId });
  let isNew = false;
  if (user) {
    await User.updateOne({ _id: user._id }, { $set: profile });
    user = await User.findById(user._id);
  } else {
    // Email and password are left out on purpose (not null): sparse unique index.
    try {
      user = await User.create({ name, telegramId, ...profile });
    } catch (err) {
      // Two logins of the same new user at once: the other one created it.
      if (err?.code !== 11000) throw err;
      user = await User.findOne({ telegramId });
      if (!user) throw err;
    }
    isNew = true;
    if (ref) {
      try {
        await applyReferralCode(user._id, ref);
        user = (await User.findById(user._id)) || user;
      } catch {
        // an unknown referral code never blocks sign-up
      }
    }
  }

  return { user, token: generateToken(user._id), isNew };
};

/** Mini App: the user is whoever Telegram signed the launch data for. */
export const completeWebAppLogin = async ({ initData, referralCode }) => {
  if (!env.telegramClientId) {
    throw new ApiError(503, 'Telegram is not configured', [], 'TELEGRAM_DISABLED');
  }
  let data;
  try {
    data = verifyInitData(initData, { botId: env.telegramClientId, botToken: env.telegramBotToken });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`Telegram Mini App launch data rejected: ${err.message}`);
    throw new ApiError(401, 'Could not confirm your Telegram account. Please reopen the app.', [], 'TELEGRAM_AUTH_FAILED');
  }
  const { user: tg, startParam } = data;
  const result = await signInTelegramUser({
    telegramId: String(tg.id),
    name: nameFromClaims({ given_name: tg.first_name, family_name: tg.last_name, preferred_username: tg.username }),
    username: tg.username,
    avatarUrl: tg.photo_url,
    // t.me/<bot>?startapp=<referral code> brings a friend's code along
    referralCode: startParam || referralCode,
  });

  // Language for bot messages; permission to write if the user allowed it.
  const update = { telegramLang: String(tg.language_code || '').toLowerCase().startsWith('ru') ? 'ru' : 'uz' };
  if (tg.allows_write_to_pm === true) update.telegramCanMessage = true;
  await User.updateOne({ _id: result.user._id }, { $set: update });
  result.user = (await User.findById(result.user._id)) || result.user;
  return result;
};
