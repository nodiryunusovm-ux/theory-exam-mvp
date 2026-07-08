import { Link } from 'react-router-dom';
import { useLang } from '../../hooks/useLang';

export default function HeroSection() {
  const { t, lang } = useLang();
  return (
    <section className="relative overflow-hidden bg-theme2 py-20 sm:py-28">
      {/* Grid pattern */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{ backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)', backgroundSize: '40px 40px' }}
      />
      {/* Blue glow */}
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 h-96 w-96 rounded-full bg-primary-600/10 blur-3xl" />

      <div className="relative mx-auto max-w-5xl px-6 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary-500/30 bg-primary-500/10 px-4 py-1.5 text-sm font-semibold text-primary-500">
          🚗 {lang === 'uz' ? "Bepul boshlash mumkin" : "Можно начать бесплатно"}
        </span>

        <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-theme sm:text-5xl lg:text-6xl">
          {t('landing.heroTitle')}
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-theme2">
          {t('landing.heroSubtitle')}
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/register"
            className="w-full rounded-md bg-primary-600 px-8 py-3.5 text-base font-semibold text-white hover:bg-primary-700 transition-colors sm:w-auto">
            {t('landing.startFree')} →
          </Link>
          <a href="#how-it-works"
            className="w-full rounded-md border border-theme2 px-8 py-3.5 text-base font-semibold text-theme hover:bg-surface transition-colors sm:w-auto">
            {t('landing.learnMore')}
          </a>
        </div>

        {/* Stats */}
        <div className="mt-14 flex flex-wrap justify-center gap-8">
          {[
            { value: '500+', label: lang === 'uz' ? 'Savollar' : 'Вопросов' },
            { value: '95%', label: lang === 'uz' ? 'Muvaffaqiyat' : 'Успешно сдают' },
            { value: '2', label: lang === 'uz' ? 'Til' : 'Языка' },
          ].map((s, i) => (
            <div key={i} className="text-center">
              <p className="text-3xl font-extrabold text-primary-500">{s.value}</p>
              <p className="mt-1 text-sm text-theme3">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
