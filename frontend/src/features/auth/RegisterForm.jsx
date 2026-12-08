import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../hooks/useLang';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import TelegramLoginButton from './TelegramLoginButton';

const initialForm = { name: '', email: '', password: '', confirmPassword: '' };

export default function RegisterForm() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const referralCode = searchParams.get('ref');

  const validate = () => {
    const e = {};
    if (!form.name.trim() || form.name.length < 2) e.name = t('auth.errors.nameRequired');
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) e.email = t('auth.errors.emailInvalid');
    if (!form.password || form.password.length < 8) e.password = t('auth.errors.passwordLength');
    if (form.password !== form.confirmPassword) e.confirmPassword = t('auth.errors.passwordsMismatch');
    return e;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setIsSubmitting(true);
    try {
      await register({ ...form, ...(referralCode && { referralCode }) });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err.fieldErrors?.length) {
        const m = {};
        err.fieldErrors.forEach((fe) => { m[fe.field] = fe.message; });
        setErrors(m);
      } else setServerError(err.message || t('common.error'));
    } finally { setIsSubmitting(false); }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {referralCode && (
        <div className="flex items-center gap-2 rounded-md border border-primary-300 bg-primary-500/10 px-4 py-2.5 text-sm text-primary-600">
          🎁 {lang === 'uz'
            ? `Taklif kodi qo'llandi: ${referralCode} — 3 kunlik Premium sovg'a!`
            : `Реферальный код применён: ${referralCode} — 3 дня Premium в подарок!`}
        </div>
      )}
      <TelegramLoginButton returnTo="/dashboard" referralCode={referralCode || undefined} />
      {serverError && (
        <div className="rounded-md border border-danger-300 bg-danger-50 px-4 py-3 text-sm text-danger-700">{serverError}</div>
      )}
      <Input label={t('auth.fullName')} name="name" autoComplete="name" placeholder="Amir Karimov" value={form.name} onChange={handleChange} error={errors.name} />
      <Input label={t('auth.email')} name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={handleChange} error={errors.email} />
      <Input label={t('auth.password')} name="password" type="password" autoComplete="new-password" placeholder="Kamida 8 ta belgi" value={form.password} onChange={handleChange} error={errors.password} />
      <Input label={t('auth.confirmPassword')} name="confirmPassword" type="password" autoComplete="new-password" placeholder="Parolni takrorlang" value={form.confirmPassword} onChange={handleChange} error={errors.confirmPassword} />
      <Button type="submit" variant="primary" size="lg" disabled={isSubmitting} className="mt-2 w-full">
        {isSubmitting ? t('auth.creatingAccount') : t('auth.createAccount')}
      </Button>
      <p className="text-center text-sm text-theme2">
        {t('auth.alreadyHaveAccount')}{' '}
        <Link to="/login" className="font-semibold text-primary-500 hover:underline">{t('auth.loginLink')}</Link>
      </p>
    </form>
  );
}
