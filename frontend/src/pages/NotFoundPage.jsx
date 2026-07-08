import { Link } from 'react-router-dom';
import { useLang } from '../hooks/useLang';

export default function NotFoundPage() {
  const { t } = useLang();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-theme px-6 text-center">
      <p className="font-extrabold text-8xl text-primary-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-theme">{t('notFound.title')}</h1>
      <p className="mt-2 max-w-sm text-theme2">{t('notFound.desc')}</p>
      <Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-md bg-primary-600 px-6 py-3 font-semibold text-white hover:bg-primary-700 transition-colors">
        {t('notFound.backHome')}
      </Link>
    </div>
  );
}
