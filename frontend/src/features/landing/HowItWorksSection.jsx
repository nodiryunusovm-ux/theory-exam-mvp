import { useLang } from '../../hooks/useLang';

export default function HowItWorksSection() {
  const { t } = useLang();

  const steps = [
    { n: '01', icon: '📝', title: t('landing.steps.s1title'), desc: t('landing.steps.s1desc'), color: 'border-primary-500 bg-primary-500/10 text-primary-500' },
    { n: '02', icon: '🔍', title: t('landing.steps.s2title'), desc: t('landing.steps.s2desc'), color: 'border-danger-500 bg-danger-500/10 text-danger-500' },
    { n: '03', icon: '🎬', title: t('landing.steps.s3title'), desc: t('landing.steps.s3desc'), color: 'border-success-500 bg-success-500/10 text-success-600' },
    { n: '04', icon: '🎯', title: t('landing.steps.s4title'), desc: t('landing.steps.s4desc'), color: 'border-warning-500 bg-warning-500/10 text-warning-500' },
  ];

  return (
    <section id="how-it-works" className="bg-theme2 py-20">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-theme sm:text-4xl">{t('landing.howItWorksTitle')}</h2>
          <p className="mt-4 text-theme2">{t('landing.howItWorksSubtitle')}</p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={i} className="relative rounded-xl border border-theme bg-surface p-6" style={{ boxShadow: 'var(--card-shadow)' }}>
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl border-2 text-xl ${s.color}`}>
                {s.icon}
              </div>
              <span className="text-xs font-bold text-theme3">{s.n}</span>
              <h3 className="mt-1 font-bold text-theme">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-theme2">{s.desc}</p>
              {i < steps.length - 1 && (
                <span className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-theme3 lg:block">→</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
