import { Navigate } from 'react-router-dom';
import Spinner from '../components/ui/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useLang } from '../hooks/useLang';
import { isMiniApp } from '../features/telegram/miniApp';

/**
 * Entry point of the Telegram Mini App (the URL set in @BotFather):
 * https://tezzprava.uz/tg — the user is signed in automatically and lands
 * in the dashboard. Opened outside Telegram it just goes to the home page.
 */
export default function TelegramMiniAppPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useLang();

  if (!isMiniApp()) return <Navigate to="/" replace />;
  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-theme">
        <Spinner size="lg" />
        <p className="font-semibold text-theme">{t('auth.telegram.finishing')}</p>
      </div>
    );
  }
  return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />;
}
