import { useLang } from '../../hooks/useLang';

export default function GamificationPreview() {
  const { t, lang } = useLang();

  return (
    <section className="bg-theme py-20">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-theme sm:text-4xl">{t('landing.gamificationTitle')}</h2>
          <p className="mt-4 text-theme2">{t('landing.gamificationSubtitle')}</p>
        </div>

        <div className="mx-auto mt-14 max-w-3xl">
          {/* Instrument cluster */}
          <div className="rounded-xl border border-theme bg-surface overflow-hidden" style={{ boxShadow: 'var(--card-shadow)' }}>
            {/* Top header */}
            <div className="border-b border-theme bg-theme2 px-6 py-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-theme">
                  {lang === 'uz' ? "Sizning natijalaringiz" : "Ваши результаты"}
                </span>
                <span className="rounded-full bg-success-500/10 px-3 py-1 text-xs font-bold text-success-600">
                  {lang === 'uz' ? "Faol" : "Активен"}
                </span>
              </div>
              {/* XP Progress */}
              <div className="mt-3">
                <div className="mb-1.5 flex justify-between text-xs text-theme3">
                  <span>{lang === 'uz' ? "7-daraja" : "7 уровень"}</span>
                  <span>2,450 / 2,800 XP</span>
                </div>
                <div className="progress-track h-2.5">
                  <div className="progress-fill h-full" style={{ width: '87%' }} />
                </div>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-3 divide-x divide-theme">
              {[
                { label: 'XP', value: '2,450', color: 'text-warning-500' },
                { label: lang === 'uz' ? 'Daraja' : 'Уровень', value: '7', color: 'text-primary-500' },
                { label: lang === 'uz' ? 'Seriya' : 'Серия', value: '12🔥', color: 'text-danger-500' },
              ].map((s, i) => (
                <div key={i} className="flex flex-col items-center py-6">
                  <span className={`text-3xl font-extrabold ${s.color}`}>{s.value}</span>
                  <span className="mt-1 text-xs font-semibold text-theme3">{s.label}</span>
                </div>
              ))}
            </div>

            {/* Achievements */}
            <div className="border-t border-theme px-6 py-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-widest text-theme3">
                {lang === 'uz' ? "Yutuqlar" : "Достижения"}
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { name: lang === 'uz' ? 'Birinchi qadam' : 'Первый шаг', earned: true },
                  { name: lang === 'uz' ? "Yo'l belgilari" : 'Знак профи', earned: true },
                  { name: lang === 'uz' ? '7 kunlik seriya' : '7-дневная серия', earned: true },
                  { name: lang === 'uz' ? 'Mukammal natija' : 'Идеальный счёт', earned: false },
                ].map((a, i) => (
                  <span key={i} className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-opacity ${a.earned ? 'border-warning-400 bg-warning-500/10 text-warning-600' : 'border-theme bg-surface2 text-theme3 opacity-40'}`}>
                    {a.earned ? '⭐' : '🔒'} {a.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
