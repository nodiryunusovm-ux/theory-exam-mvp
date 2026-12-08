import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../../hooks/useTheme';
import { useLang } from '../../hooks/useLang';
import { getWebApp, getTelegramUser, isMiniApp, supports } from './miniApp';

// Pages where Telegram's back button stays hidden (top level of the app).
const ROOT_PATHS = new Set(['/', '/tg', '/dashboard', '/login']);

// Header / background colors that match the site's own themes.
const COLORS = {
  dark: { bg: '#0F172A', header: '#0F172A' },
  light: { bg: '#F8FAFC', header: '#FFFFFF' },
};
const PREFS_KEY = 'tg_prefs_applied';

/**
 * Connects the site to the Telegram Mini App shell. Renders nothing and does
 * nothing outside Telegram.
 *  - tells Telegram the app is ready and expands it to full height;
 *  - first launch: takes the theme (dark/light) and language (uz/ru) from Telegram;
 *  - matches Telegram's header color to the site's theme;
 *  - shows Telegram's back button on inner pages.
 */
export default function MiniAppBridge() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { setLang } = useLang();
  const started = useRef(false);

  // Once: ready, expand, theme and language from Telegram.
  useEffect(() => {
    if (started.current || !isMiniApp()) return;
    started.current = true;
    const webApp = getWebApp();
    try {
      webApp?.ready?.();
      webApp?.expand?.();
    } catch { /* older Telegram apps */ }

    // Only the first time: afterwards the user's own choice in the app wins.
    try {
      if (!localStorage.getItem(PREFS_KEY)) {
        if (webApp?.colorScheme === 'dark' || webApp?.colorScheme === 'light') setTheme(webApp.colorScheme);
        const code = getTelegramUser()?.language_code || '';
        setLang(code.startsWith('ru') ? 'ru' : 'uz');
        localStorage.setItem(PREFS_KEY, '1');
      }
    } catch { /* storage unavailable */ }
  }, [setTheme, setLang]);

  // Header color follows the site theme.
  useEffect(() => {
    const webApp = getWebApp();
    if (!webApp || !supports('6.1')) return;
    const c = COLORS[theme] || COLORS.dark;
    try {
      webApp.setHeaderColor?.(c.header);
      webApp.setBackgroundColor?.(c.bg);
    } catch { /* not supported */ }
  }, [theme]);

  // Telegram's back button on inner pages.
  useEffect(() => {
    const back = getWebApp()?.BackButton;
    if (!back || !supports('6.1')) return undefined;
    const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/dashboard'));
    if (ROOT_PATHS.has(location.pathname)) {
      back.hide();
      return undefined;
    }
    back.show();
    back.onClick(goBack);
    return () => back.offClick(goBack);
  }, [location.pathname, navigate]);

  return null;
}
