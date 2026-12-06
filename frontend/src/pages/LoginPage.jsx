import { Link } from 'react-router-dom';
import LoginForm from '../features/auth/LoginForm';
import { useLang } from '../hooks/useLang';

export default function LoginPage() {
  const { t, lang } = useLang();
  return (
    <div className="flex min-h-screen bg-theme">
      {/* Left decorative */}
      <div className="relative hidden flex-1 items-center justify-center overflow-hidden bg-primary-900 lg:flex">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-10"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '40px 40px' }}
        />
        <div className="relative max-w-xs px-10 text-center">
          <p className="text-5xl">🏆</p>
          <p className="mt-6 text-xl font-bold leading-snug text-white">
            {lang === 'uz' ? "Kunlik seriyangizni davom ettiring!" : "Продолжите свою серию!"}
          </p>
          <p className="mt-3 text-sm text-primary-300">
            {lang === 'uz' ? "Natijalaringiz saqlanadi." : "Ваш прогресс сохранён."}
          </p>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <Link to="/" className="mb-10 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M12 3L20 9V21H15V15H9V21H4V9L12 3Z" fill="white"/>
            </svg>
          </div>
          <span className="font-bold text-theme">tezzPrava</span>
        </Link>

        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-2xl font-extrabold tracking-tight text-theme">{t('auth.loginTitle')}</h1>
          <p className="mt-2 text-sm text-theme2">{t('auth.loginSubtitle')}</p>
          <div className="mt-8">
            <LoginForm />
          </div>
        </div>
      </div>
    </div>
  );
}
