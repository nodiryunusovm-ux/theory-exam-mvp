import { useEffect, useState } from 'react';
import { getTelegramConfigApi, getTelegramLoginUrlApi } from './authApi';
import { useLang } from '../../hooks/useLang';
import { isMiniApp } from '../telegram/miniApp';

// One pending Telegram login, kept in sessionStorage while the visitor is on
// Telegram: { state, codeVerifier, redirectUri, returnTo, referralCode }.
export const TG_LOGIN_KEY = 'tg_login';

const base64url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const randomString = (byteCount) => {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return base64url(bytes);
};

/** PKCE: the verifier stays here, Telegram gets only its SHA-256. */
const pkceChallenge = async (verifier) =>
  base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));

function PlaneIcon() {
  // Generic paper-plane icon.
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21.5 3.5L2.8 10.7c-.9.4-.9 1.6.1 1.9l4.6 1.5 1.8 5.6c.3.9 1.4 1.1 2 .4l2.6-2.7 4.7 3.4c.7.5 1.7.1 1.9-.8l3-14.6c.2-1.1-.9-2-1.9-1.6z" fill="currentColor" opacity="0.25" />
      <path d="M21.5 3.5L2.8 10.7c-.9.4-.9 1.6.1 1.9l4.6 1.5 1.8 5.6c.3.9 1.4 1.1 2 .4l2.6-2.7 4.7 3.4c.7.5 1.7.1 1.9-.8l3-14.6c.2-1.1-.9-2-1.9-1.6zM7.5 14.1l10.6-7.4-8.4 8.8-.4 3.4-1.8-4.8z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * "Log in with Telegram". Renders nothing until the server confirms Telegram
 * login is configured. `returnTo` is where to land after a successful login.
 */
export default function TelegramLoginButton({ returnTo = '/dashboard', referralCode, withDivider = true }) {
  const { t } = useLang();
  const [enabled, setEnabled] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    getTelegramConfigApi().then((cfg) => { if (alive) setEnabled(Boolean(cfg?.enabled)); });
    return () => { alive = false; };
  }, []);

  // Inside the Mini App the user is signed in automatically; the web login flow isn't needed there.
  if (!enabled || isMiniApp()) return null;

  const handleClick = async () => {
    if (opening) return;
    setOpening(true);
    setError('');
    try {
      const state = randomString(16);
      const codeVerifier = randomString(32);
      const codeChallenge = await pkceChallenge(codeVerifier);
      const { url, redirectUri } = await getTelegramLoginUrlApi({ state, codeChallenge });
      sessionStorage.setItem(TG_LOGIN_KEY, JSON.stringify({ state, codeVerifier, redirectUri, returnTo, referralCode }));
      window.location.assign(url);
    } catch (e) {
      setError(e.message || t('auth.telegram.failed'));
      setOpening(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={handleClick}
        disabled={opening}
        className="flex w-full items-center justify-center gap-2.5 rounded-md bg-[#2AABEE] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#229ED9] disabled:cursor-wait disabled:opacity-70"
      >
        <PlaneIcon />
        {opening ? t('auth.telegram.opening') : t('auth.telegram.button')}
      </button>
      {error && <p className="text-sm font-medium text-danger-600">{error}</p>}
      {withDivider && (
        <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-theme3">
          <span className="h-px flex-1 bg-[var(--border)]" />
          {t('auth.telegram.or')}
          <span className="h-px flex-1 bg-[var(--border)]" />
        </div>
      )}
    </div>
  );
}
