import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../hooks/useLang';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import TelegramLoginButton from './TelegramLoginButton';

export default function LoginForm() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const errs = {};
    if (!form.email.trim()) errs.email = t('auth.errors.emailRequired');
    if (!form.password) errs.password = t('auth.errors.passwordRequired');
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setIsSubmitting(true);
    try {
      await login(form);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err.message || t('common.error'));
    } finally { setIsSubmitting(false); }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <TelegramLoginButton returnTo={redirectTo} />
      {serverError && (
        <div className="rounded-md border border-danger-300 bg-danger-50 px-4 py-3 text-sm text-danger-700">{serverError}</div>
      )}
      <Input label={t('auth.email')} name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={handleChange} error={errors.email} />
      <Input label={t('auth.password')} name="password" type="password" autoComplete="current-password" placeholder="••••••••" value={form.password} onChange={handleChange} error={errors.password} />
      <Link to="/forgot-password" className="-mt-2 self-end text-xs font-semibold text-primary-500 hover:underline">
  {lang === 'uz' ? 'Parolni unutdingizmi?' : 'Забыли пароль?'}
</Link>
      <Button type="submit" variant="primary" size="lg" disabled={isSubmitting} className="mt-2 w-full">
        {isSubmitting ? t('auth.loggingIn') : t('auth.loginTitle')}
      </Button>
      <p className="text-center text-sm text-theme2">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="font-semibold text-primary-500 hover:underline">{t('auth.registerLink')}</Link>
      </p>
    </form>
  );
}
