import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import { useLang } from '../../hooks/useLang';
import { fmt } from '../../i18n/fmt';

const LEVEL_COLORS = {
  early: { ring: 'var(--color-danger-500)', text: 'text-danger-500' },
  progress: { ring: 'var(--color-warning-500)', text: 'text-warning-500' },
  almost: { ring: 'var(--color-primary-500)', text: 'text-primary-500' },
  ready: { ring: 'var(--color-success-500)', text: 'text-success-600' },
};

function Ring({ value, color }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--border)" strokeWidth="10" />
      <circle
        cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)}
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
    </svg>
  );
}

/**
 * Exam readiness: one number, what it is made of, weak topics, and the
 * "work on mistakes" button.
 */
export default function ReadinessCard({ progress, onStartMistakes, startingMistakes, mistakesError }) {
  const { t, lang } = useLang();
  if (!progress) return null;

  const { readiness, level, answeredTotal, recentAccuracy, mastered, bankSize, examAvg, mistakes, weakTopics = [] } = progress;
  const colors = LEVEL_COLORS[level] || LEVEL_COLORS.early;
  const hasHistory = answeredTotal > 0;
  const topicTitle = (tp) => tp[`title_${lang}`] || tp.title_uz || tp.title || '';

  const parts = [
    { label: t('progress.accuracy'), value: hasHistory ? `${recentAccuracy}%` : '—' },
    { label: t('progress.mastered'), value: `${mastered} / ${bankSize}` },
    { label: t('progress.exams'), value: examAvg === null ? t('progress.notYet') : `${examAvg}%` },
  ];

  return (
    <section className="mb-6 rounded-xl border border-theme bg-surface p-5" style={{ boxShadow: 'var(--card-shadow)' }}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {/* Score */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <Ring value={readiness} color={colors.ring} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-extrabold ${colors.text}`}>{readiness}%</span>
            </div>
          </div>
          <div className="sm:hidden">
            <p className="text-xs font-bold uppercase tracking-widest text-theme3">{t('progress.title')}</p>
            <p className={`mt-1 text-lg font-bold ${colors.text}`}>{t(`progress.levels.${level}`)}</p>
          </div>
        </div>

        <div className="flex-1">
          <div className="hidden sm:block">
            <p className="text-xs font-bold uppercase tracking-widest text-theme3">{t('progress.title')}</p>
            <p className={`mt-1 text-lg font-bold ${colors.text}`}>{t(`progress.levels.${level}`)}</p>
          </div>
          <p className="mt-1 text-sm text-theme2">{t(hasHistory ? `progress.hints.${level}` : 'progress.hints.start')}</p>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {parts.map((p) => (
              <div key={p.label} className="rounded-lg border border-theme bg-surface2 px-3 py-2">
                <p className="text-sm font-bold text-theme">{p.value}</p>
                <p className="mt-0.5 text-xs leading-tight text-theme3">{p.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {/* Mistakes */}
        <div className="flex flex-col justify-between gap-3 rounded-lg border border-warning-300 bg-warning-500/5 p-4">
          <div>
            <p className="text-sm font-bold text-theme">❤️ {t('progress.mistakesTitle')}</p>
            <p className="mt-0.5 text-xs text-theme2">
              {mistakes > 0 ? fmt(t('progress.mistakesCount'), { n: mistakes }) : t('progress.noMistakesDesc')}
            </p>
          </div>
          {mistakes > 0 ? (
            <Button onClick={onStartMistakes} variant="primary" size="sm" disabled={startingMistakes}>
              {t('progress.mistakesStart')} →
            </Button>
          ) : (
            <p className="text-xs font-semibold text-theme3">{t('progress.noMistakes')}</p>
          )}
          {mistakesError && <p className="text-xs font-medium text-danger-600">{mistakesError}</p>}
        </div>

        {/* Weak topics */}
        <div className="rounded-lg border border-theme bg-surface2 p-4">
          <p className="text-sm font-bold text-theme">🎯 {t('progress.weakTitle')}</p>
          {weakTopics.length > 0 ? (
            <ul className="mt-2 flex flex-col gap-1.5">
              {weakTopics.map((tp) => (
                <li key={tp.topicId}>
                  <Link to={`/topics/${tp.topicId}`} className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-surface transition-colors">
                    <span className="truncate font-medium text-theme">{topicTitle(tp)}</span>
                    <span className="shrink-0 text-xs font-bold text-danger-500">{fmt(t('progress.weakAccuracy'), { accuracy: tp.accuracy })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-xs text-theme3">—</p>
          )}
        </div>
      </div>
    </section>
  );
}
