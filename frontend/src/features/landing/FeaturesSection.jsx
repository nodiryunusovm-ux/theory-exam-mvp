import { useLang } from '../../hooks/useLang';

export default function FeaturesSection() {
  const { t } = useLang();

  const features = [
    { icon: '📋', color: 'bg-primary-500/10 text-primary-500', title: t('landing.features.questions'), desc: t('landing.features.questionsDesc') },
    { icon: '🎬', color: 'bg-danger-500/10 text-danger-500', title: t('landing.features.video'), desc: t('landing.features.videoDesc') },
    { icon: '📊', color: 'bg-success-500/10 text-success-600', title: t('landing.features.progress'), desc: t('landing.features.progressDesc') },
    { icon: '🏆', color: 'bg-warning-500/10 text-warning-500', title: t('landing.features.gamified'), desc: t('landing.features.gamifiedDesc') },
  ];

  return (
    <section className="bg-theme py-20">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-theme sm:text-4xl">{t('landing.featuresTitle')}</h2>
          <p className="mt-4 text-theme2">{t('landing.featuresSubtitle')}</p>
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <div key={i} className="rounded-xl border border-theme bg-surface p-6 transition-all hover:-translate-y-1 hover:border-primary-500/40" style={{ boxShadow: 'var(--card-shadow)' }}>
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${f.color}`}>
                {f.icon}
              </div>
              <h3 className="font-bold text-theme">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-theme2">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
