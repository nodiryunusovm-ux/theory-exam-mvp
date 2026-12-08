/**
 * Telegram Mini App support: the same site, opened inside the bot.
 *
 * Telegram passes the launch data in the URL hash (#tgWebAppData=…). It is
 * read once at startup and kept in sessionStorage, because the hash is gone
 * after the first in-app navigation and a reload of the WebView would
 * otherwise lose it. index.html loads Telegram's script only in this case.
 */

const INIT_KEY = 'tg_init_data';

const readLaunchData = () => {
  try {
    const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
    const fromHash = new URLSearchParams(hash).get('tgWebAppData');
    if (fromHash) {
      sessionStorage.setItem(INIT_KEY, fromHash);
      sessionStorage.setItem('tg_miniapp', '1');
      return fromHash;
    }
    return sessionStorage.getItem(INIT_KEY) || '';
  } catch {
    return '';
  }
};

const launchData = readLaunchData();

// A friend's referral code in the launch URL (tezzprava.uz/tg?ref=CODE).
const readLaunchReferral = () => {
  try {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref && /^[A-Za-z0-9_-]{1,32}$/.test(ref)) sessionStorage.setItem('tg_ref', ref);
    return sessionStorage.getItem('tg_ref') || '';
  } catch {
    return '';
  }
};
const launchReferral = readLaunchReferral();
export const getLaunchReferral = () => launchReferral;

/**
 * Opens a link from inside Telegram the way Telegram expects (t.me links in
 * Telegram itself, others in the browser); a normal new tab elsewhere.
 */
export const openExternal = (url) => {
  const webApp = getWebApp();
  try {
    if (webApp && /^https:\/\/t\.me\//.test(url) && webApp.openTelegramLink) return webApp.openTelegramLink(url);
    if (webApp?.openLink) return webApp.openLink(url);
  } catch { /* fall through */ }
  window.open(url, '_blank', 'noopener,noreferrer');
  return undefined;
};

/** Telegram's WebApp object, when the script is loaded. */
export const getWebApp = () => (typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined);

/** The signed launch data the server checks to sign the user in. */
export const getInitData = () => getWebApp()?.initData || launchData;

export const isMiniApp = () => Boolean(getInitData());

/** The Telegram user as Telegram describes it (display only — never trusted by the server). */
export const getTelegramUser = () => {
  const unsafe = getWebApp()?.initDataUnsafe?.user;
  if (unsafe) return unsafe;
  try {
    return JSON.parse(new URLSearchParams(getInitData()).get('user') || 'null');
  } catch {
    return null;
  }
};

/** `true` when the running Telegram app supports this Bot API version. */
export const supports = (version) => {
  const webApp = getWebApp();
  try {
    return Boolean(webApp?.isVersionAtLeast?.(version));
  } catch {
    return false;
  }
};
