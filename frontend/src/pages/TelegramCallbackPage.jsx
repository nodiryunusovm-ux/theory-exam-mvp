import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Spinner from '../components/ui/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useLang } from '../hooks/useLang';
import { TG_BINDING_KEY, TG_RETURN_KEY } from '../features/auth/TelegramLoginButton';

/** Where Telegram sends the visitor back: /auth/telegram?code=…&state=… */
export default function TelegramCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { telegramLogin } = useAuth();
  const { t } = useLang();
  const [error, setError] = useState('');
  const started = useRef(false); // the code works once: never send it twice

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const code = params.get('code');
    const state = params.get('state');
    const binding = sessionStorage.getItem(TG_BINDING_KEY);
    const returnTo = sessionStorage.getItem(TG_RETURN_KEY) || '/dashboard';
    sessionStorage.removeItem(TG_BINDING_KEY);
    sessionStorage.removeItem(TG_RETURN_KEY);

    if (params.get('error')) { setError(t('auth.telegram.cancelled')); return; }
    if (!code || !state || !binding) { setError(t('auth.telegram.expired')); return; }

    telegramLogin({ code, state, binding })
      .then(() => navigate(returnTo.startsWith('/') ? returnTo : '/dashboard', { replace: true }))
      .catch((e) => {
        setError(e.code === 'TELEGRAM_STATE_INVALID' ? t('auth.telegram.expired') : (e.message || t('auth.telegram.failed')));
      });
  }, [params, telegramLogin, navigate, t]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-theme px-6 text-center">
      {error ? (
        <>
          <p className="text-4xl">⚠️</p>
          <p className="max-w-sm font-semibold text-theme">{error}</p>
          <Link to="/login" className="rounded-md bg-primary-600 px-6 py-3 text-sm font-semibold text-white hover:bg-primary-700 transition-colors">
            {t('auth.telegram.backToLogin')}
          </Link>
        </>
      ) : (
        <>
          <Spinner size="lg" />
          <p className="font-semibold text-theme">{t('auth.telegram.finishing')}</p>
        </>
      )}
    </div>
  );
}
