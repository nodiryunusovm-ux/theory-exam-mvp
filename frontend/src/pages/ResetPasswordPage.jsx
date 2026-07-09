import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { useLang } from '../hooks/useLang';
import { resetPasswordApi } from '../features/auth/authApi';

export default function ResetPasswordPage() {
  const { lang } = useLang();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const missingLink = !token || !email;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError(lang === 'uz' ? "Parol kamida 8 ta belgidan iborat bo'lishi kerak" : 'Пароль должен содержать не менее 8 символов');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError(lang === 'uz' ? 'Parollar mos kelmaydi' : 'Пароли не совпадают');
      return;
    }

    setIsSubmitting(true);
    try {
      await resetPasswordApi({ email, token, password: form.password, confirmPassword: form.confirmPassword });
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.message || (lang === 'uz' ? 'Xatolik yuz berdi' : 'Произошла ошибка'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-theme px-6">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-10 flex items-center justify-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M12 3L20 9V21H15V15H9V21H4V9L12 3Z" fill="white" />
            </svg>
          </div>
          <span className="font-bold text-theme">RoadReady</span>
        </Link>

        {missingLink ? (
          <div className="rounded-xl border border-danger-300 bg-danger-50 p-6 text-center">
            <p className="text-3xl">⚠️</p>
            <h1 className="mt-3 text-lg font-bold text-danger-700">
              {lang === 'uz' ? "Noto'g'ri havola" : 'Некорректная ссылка'}
            </h1>
            <p className="mt-2 text-sm text-danger-600">
              {lang === 'uz'
                ? "Bu havola yaroqsiz. Iltimos, parolni tiklashni qaytadan so'rang."
                : 'Эта ссылка недействительна. Пожалуйста, запросите сброс пароля заново.'}
            </p>
            <Link to="/forgot-password" className="mt-4 inline-block text-sm font-semibold text-primary-500 hover:underline">
              {lang === 'uz' ? "Qaytadan so'rash" : 'Запросить снова'}
            </Link>
          </div>
        ) : done ? (
          <div className="rounded-xl border border-success-500/30 bg-success-500/5 p-6 text-center">
            <p className="text-3xl">✅</p>
            <h1 className="mt-3 text-lg font-bold text-theme">
              {lang === 'uz' ? 'Parol yangilandi!' : 'Пароль обновлён!'}
            </h1>
            <p className="mt-2 text-sm text-theme2">
              {lang === 'uz' ? 'Kirish sahifasiga yo\'naltirilmoqda...' : 'Перенаправляем на страницу входа...'}
            </p>
          </div>
        ) : (
          <>
            <h1 className="text-center text-2xl font-extrabold tracking-tight text-theme">
              {lang === 'uz' ? 'Yangi parol' : 'Новый пароль'}
            </h1>
            <p className="mt-2 text-center text-sm text-theme2">
              {email}
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-4">
              {error && (
                <div className="rounded-md border border-danger-300 bg-danger-50 px-4 py-3 text-sm text-danger-700">
                  {error}
                </div>
              )}
              <Input
                label={lang === 'uz' ? 'Yangi parol' : 'Новый пароль'}
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder={lang === 'uz' ? 'Kamida 8 ta belgi' : 'Минимум 8 символов'}
                value={form.password}
                onChange={handleChange}
              />
              <Input
                label={lang === 'uz' ? 'Parolni tasdiqlang' : 'Подтвердите пароль'}
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder={lang === 'uz' ? 'Parolni takrorlang' : 'Повторите пароль'}
                value={form.confirmPassword}
                onChange={handleChange}
              />
              <Button type="submit" variant="primary" size="lg" disabled={isSubmitting} className="mt-2 w-full">
                {isSubmitting
                  ? (lang === 'uz' ? 'Saqlanmoqda...' : 'Сохранение...')
                  : (lang === 'uz' ? 'Parolni yangilash' : 'Обновить пароль')}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}