import { Link } from 'react-router-dom';
import { useLang } from '../../hooks/useLang';

export default function PricingPreview() {
  const { lang } = useLang();

  const freePlans = lang === 'uz'
    ? ['Kuniga 3 ta test', 'Birinchi 2 ta mavzu', 'Asosiy statistika']
    : ['3 теста в день', 'Первые 2 темы', 'Базовая статистика'];

  const premiumPlans = lang === 'uz'
    ? ['Cheksiz testlar', 'Barcha mavzular', 'Bellashuvlar', 'Haqiqiy imtihon simulyatori', 'Video tushuntirishlar']
    : ['Безлимитные тесты', 'Все темы', 'Баттлы', 'Симулятор экзамена', 'Видеообъяснения'];

  return (
    <section className="bg-theme2 py-20">
      <div className="mx-auto max-w-4xl px-6">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-theme sm:text-4xl">{lang === 'uz' ? "Narxlar" : "Тарифы"}</h2>
          <p className="mt-4 text-theme2">{lang === 'uz' ? "Bepul boshlang." : "Начните бесплатно."}</p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2">
          {/* Free */}
          <div className="rounded-xl border border-theme bg-surface p-8" style={{ boxShadow: 'var(--card-shadow)' }}>
            <span className="inline-flex rounded-full border border-theme bg-surface2 px-3 py-1 text-xs font-semibold text-theme2">
              {lang === 'uz' ? "Bepul" : "Бесплатно"}
            </span>
            <p className="mt-4 text-4xl font-extrabold text-theme">$0</p>
            <p className="text-sm text-theme3">{lang === 'uz' ? "muddatsiz" : "навсегда"}</p>
            <ul className="mt-6 space-y-3">
              {freePlans.map((f, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm text-theme2">
                  <span className="text-success-600">✓</span> {f}
                </li>
              ))}
            </ul>
          </div>

          {/* Premium */}
          <div className="relative rounded-xl border-2 border-primary-500 bg-surface p-8" style={{ boxShadow: 'var(--card-shadow)' }}>
            <span className="absolute -top-3 left-6 rounded-full bg-primary-600 px-3 py-1 text-xs font-bold text-white">
              {lang === 'uz' ? "Tavsiya etiladi" : "Рекомендуется"}
            </span>
            <span className="inline-flex rounded-full bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-500">
              Premium
            </span>
            <p className="mt-4 text-4xl font-extrabold text-theme">$4.99</p>
            <p className="text-sm text-theme3">{lang === 'uz' ? "oyiga" : "в месяц"}</p>
            <ul className="mt-6 space-y-3">
              {premiumPlans.map((f, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm text-theme2">
                  <span className="text-primary-500">✓</span> {f}
                </li>
              ))}
            </ul>
            <Link to="/pricing" className="mt-6 flex w-full items-center justify-center rounded-md bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 transition-colors">
              {lang === 'uz' ? "Premium olish" : "Получить Premium"} →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
