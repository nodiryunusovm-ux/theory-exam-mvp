import { useState } from 'react';
import { Link } from 'react-router-dom';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { useLang } from '../hooks/useLang';
import { forgotPasswordApi } from '../features/auth/authApi';

export default function ForgotPasswordPage() {
  const { lang } = useLang();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      setError(lang === 'uz' ? "To'g'ri elektron pochta manzilini kiriting" : 'Введите корректный email');
      return;
    }

    setIsSubmitting(true);
    try {
      await forgotPasswordApi(email);
      setSent(true);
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
          <span className="font-bold text-theme">tezzPrava</span>
        </Link>

        {sent ? (
          <div className="rounded-xl border border-success-500/30 bg-success-500/5 p-6 text-center">
            <p className="text-3xl">📧</p>
            <h1 className="mt-3 text-lg font-bold text-theme">
              {lang === 'uz' ? 'Xat yuborildi' : 'Письмо отправлено'}
            </h1>
            <p className="mt-2 text-sm text-theme2">
              {lang === 'uz'
                ? "Agar bu email bilan hisob mavjud bo'lsa, parolni tiklash havolasi yuborildi. Pochtangizni tekshiring (spam papkasini ham)."
                : 'Если аккаунт с этим email существует, мы отправили ссылку для сброса пароля. Проверьте почту (и папку "Спам").'}
            </p>
            <Link to="/login" className="mt-5 inline-block text-sm font-semibold text-primary-500 hover:underline">
              {lang === 'uz' ? '← Kirish sahifasiga qaytish' : '← Вернуться на страницу входа'}
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-center text-2xl font-extrabold tracking-tight text-theme">
              {lang === 'uz' ? 'Parolni unutdingizmi?' : 'Забыли пароль?'}
            </h1>
            <p className="mt-2 text-center text-sm text-theme2">
              {lang === 'uz'
                ? 'Email manzilingizni kiriting, tiklash havolasini yuboramiz.'
                : 'Введите email, и мы отправим ссылку для сброса пароля.'}
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-4">
              {error && (
                <div className="rounded-md border border-danger-300 bg-danger-50 px-4 py-3 text-sm text-danger-700">
                  {error}
                </div>
              )}
              <Input
                label={lang === 'uz' ? 'Elektron pochta' : 'Email'}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" variant="primary" size="lg" disabled={isSubmitting} className="mt-2 w-full">
                {isSubmitting
                  ? (lang === 'uz' ? 'Yuborilmoqda...' : 'Отправка...')
                  : (lang === 'uz' ? 'Havola yuborish' : 'Отправить ссылку')}
              </Button>
              <Link to="/login" className="text-center text-sm font-semibold text-primary-500 hover:underline">
                {lang === 'uz' ? '← Kirish sahifasiga qaytish' : '← Вернуться на страницу входа'}
              </Link>
            </form>
          </>
        )}
      </div>
    </div>
  );
}