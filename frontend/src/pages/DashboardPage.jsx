import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';
import { getDashboardApi, getTestHistoryApi, getProgressApi } from '../features/dashboard/dashboardApi';
import ReadinessCard from '../features/dashboard/ReadinessCard';
import { startMistakesTestApi } from '../features/quiz/quizApi';
import { fmt } from '../i18n/fmt';
import { useAuth } from '../hooks/useAuth';
import { useLang } from '../hooks/useLang';

const ACTION_CARDS = (t, lang, isPremium, mistakes, onStartMistakes) => [
  { to: '/topics', icon: '📚', label: lang === 'uz' ? 'Barcha testlar' : 'Все тесты', desc: lang === 'uz' ? 'Mavzu bo\'yicha mashq' : 'Практика по темам', color: 'border-primary-500 hover:bg-primary-50' },
  { to: '/battles', icon: '⚔️', label: lang === 'uz' ? 'Bellashuv' : 'Баттл', desc: lang === 'uz' ? 'Do\'stingizni chaqiring' : 'Вызовите друга', color: 'border-danger-500 hover:bg-danger-50', premium: true },
  { to: isPremium ? '/exam' : '/pricing', icon: '🎯', label: lang === 'uz' ? 'Haqiqiy imtihon' : 'Реальный экзамен', desc: lang === 'uz' ? '30 daqiqa, 20 savol' : '30 минут, 20 вопросов', color: 'border-success-600 hover:bg-success-50', premium: true },
  {
    onClick: onStartMistakes, icon: '❤️', label: t('progress.mistakesTitle'),
    desc: mistakes > 0 ? fmt(t('progress.mistakesCount'), { n: mistakes }) : t('progress.noMistakes'),
    color: 'border-warning-500 hover:bg-warning-50', disabled: !mistakes,
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [progress, setProgress] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [startingMistakes, setStartingMistakes] = useState(false);
  const [mistakesError, setMistakesError] = useState('');

  useEffect(() => {
    let mounted = true;
    Promise.all([getDashboardApi(), getTestHistoryApi()])
      .then(([d, h]) => { if (mounted) { setStats(d.stats); setHistory(h); } })
      .finally(() => { if (mounted) setIsLoading(false); });
    // Readiness is extra: the page works without it.
    getProgressApi().then((p) => { if (mounted) setProgress(p); }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const handleStartMistakes = async () => {
    if (startingMistakes) return;
    setStartingMistakes(true);
    setMistakesError('');
    try {
      const { attemptId, questions } = await startMistakesTestApi();
      navigate(`/quiz/${attemptId}`, { state: { questions, topicTitle: t('progress.mistakesTitle'), mode: 'mistakes' } });
    } catch (e) {
      setMistakesError(e.code === 'DAILY_LIMIT' ? t('progress.dailyLimit') : e.code === 'NO_MISTAKES' ? t('progress.noMistakes') : e.message);
      setStartingMistakes(false);
    }
  };

  const xp = stats?.xp ?? 0;
  const level = stats?.level ?? 1;
  const streak = stats?.streak ?? 0;
  const completed = stats?.completedTests ?? 0;
  const rate = stats?.correctAnswerRate ?? 0;
  const isPremium = user?.subscription === 'premium';

  // XP progress to next level
  let threshold = 0;
  for (let l = 1; l < level; l++) threshold += l * 100;
  const nextThreshold = threshold + level * 100;
  const xpInLevel = xp - threshold;
  const xpNeeded = nextThreshold - threshold;
  const xpProgress = Math.min(100, Math.round((xpInLevel / xpNeeded) * 100));

  const greeting = () => {
    const h = new Date().getHours();
    if (lang === 'uz') {
      if (h < 12) return 'Xayrli tong';
      if (h < 18) return 'Xayrli kun';
      return 'Xayrli kech';
    } else {
      if (h < 12) return 'Доброе утро';
      if (h < 18) return 'Добрый день';
      return 'Добрый вечер';
    }
  };

  if (isLoading) return <div className="flex min-h-screen flex-col bg-theme"><Navbar /><div className="flex flex-1 items-center justify-center"><Spinner size="lg" /></div></div>;

  return (
    <div className="flex min-h-screen flex-col bg-theme">
      <Navbar />
      <main className="flex-1 px-4 py-6 lg:px-6">
        <div className="mx-auto max-w-5xl">

          {/* Header */}
          <div className="mb-6">
            <p className="text-sm font-medium text-theme3">{greeting()}</p>
            <h1 className="mt-1 text-2xl font-bold text-theme">
              {user?.name?.split(' ')[0]} 👋
            </h1>
          </div>

          <ReadinessCard
            progress={progress}
            onStartMistakes={handleStartMistakes}
            startingMistakes={startingMistakes}
            mistakesError={mistakesError}
          />

          {/* XP Progress bar — like OsonPrava */}
          <div className="mb-6 rounded-xl border border-theme bg-surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-theme">
                  {lang === 'uz' ? `${level}-daraja` : `${level} уровень`}
                </span>
                {isPremium && <Badge tone="warning">Premium</Badge>}
              </div>
              <span className="text-xs font-medium text-theme3">
                {xp.toLocaleString()} / {nextThreshold.toLocaleString()} XP
              </span>
            </div>
            <div className="progress-track h-3">
              <div className="progress-fill h-full" style={{ width: `${xpProgress}%` }} />
            </div>
            <div className="mt-2 flex gap-4 text-xs text-theme3">
              <span>✅ {completed} {lang === 'uz' ? 'test' : 'тестов'}</span>
              <span>🎯 {rate}% {lang === 'uz' ? 'to\'g\'ri' : 'правильно'}</span>
              <span>🔥 {streak} {lang === 'uz' ? 'kun' : 'дней'}</span>
            </div>
          </div>

          {/* Stats row */}
          <div className="mb-6 grid grid-cols-4 gap-3">
            {[
              { label: 'XP', value: xp.toLocaleString(), icon: '⭐', color: 'text-warning-500' },
              { label: lang === 'uz' ? 'Daraja' : 'Уровень', value: level, icon: '📈', color: 'text-primary-500' },
              { label: lang === 'uz' ? 'Seriya' : 'Серия', value: `${streak}🔥`, icon: '', color: 'text-danger-500' },
              { label: lang === 'uz' ? 'Testlar' : 'Тесты', value: completed, icon: '✅', color: 'text-success-600' },
            ].map((s, i) => (
              <div key={i} className="rounded-xl border border-theme bg-surface p-3 text-center">
                <p className={`text-xl font-extrabold ${s.color}`}>{s.value}</p>
                <p className="mt-0.5 text-xs text-theme3">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Action cards — like OsonPrava */}
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {ACTION_CARDS(t, lang, isPremium, progress?.mistakes ?? 0, handleStartMistakes).map((card, i) => {
              const Tag = card.onClick ? 'button' : Link;
              const linkProps = card.onClick
                ? { type: 'button', onClick: card.onClick, disabled: card.disabled || startingMistakes }
                : { to: card.to };
              return (
              <Tag
                key={i}
                {...linkProps}
                className={`flex flex-col gap-2 rounded-xl border-2 bg-surface p-4 text-left transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${card.color}`}
              >
                <span className="text-2xl">{card.icon}</span>
                <div>
                  <p className="text-sm font-bold text-theme">{card.label}</p>
                  <p className="mt-0.5 text-xs text-theme3 line-clamp-2">{card.desc}</p>
                </div>
                {card.premium && !isPremium && (
                  <span className="self-start rounded-full bg-warning-100 px-2 py-0.5 text-xs font-bold text-warning-700">
                    Premium
                  </span>
                )}
              </Tag>
              );
            })}
          </div>

          {/* Referral banner */}
          <Link
            to="/referral"
            className="mb-6 flex items-center gap-4 rounded-xl border border-primary-300 bg-primary-500/5 p-4 transition-all hover:-translate-y-0.5 hover:bg-primary-500/10"
          >
            <span className="text-3xl">🎁</span>
            <div className="flex-1">
              <p className="text-sm font-bold text-theme">
                {lang === 'uz' ? "Do'stingizni taklif qiling — 3 kun Premium oling!" : 'Пригласи друга — получи 3 дня Premium!'}
              </p>
              <p className="text-xs text-theme2">
                {lang === 'uz' ? 'Cheklovsiz — har bir do\'st uchun' : 'Без ограничений — за каждого друга'}
              </p>
            </div>
            <span className="text-primary-500">→</span>
          </Link>

          {/* Recent history */}
          {history.length > 0 && (
            <div>
              <h2 className="mb-3 text-base font-bold text-theme">
                {lang === 'uz' ? "So'nggi testlar" : "Последние тесты"}
              </h2>
              <div className="flex flex-col gap-2">
                {history.slice(0, 5).map((attempt) => (
                  <div key={attempt._id} className="flex items-center justify-between rounded-xl border border-theme bg-surface px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold ${
                        attempt.score >= 70 ? 'bg-success-100 text-success-700' : 'bg-danger-100 text-danger-600'
                      }`}>
                        {attempt.score}%
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-theme">
                          {attempt.mode === 'mistakes'
                            ? t('progress.mistakesTitle')
                            : attempt.topic?.[`title_${lang}`] || attempt.topic?.title_uz || attempt.topic?.title}
                        </p>
                        <p className="text-xs text-theme3">
                          {attempt.correctCount} {lang === 'uz' ? "to'g'ri" : "правильно"} · {new Date(attempt.completedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-warning-600">+{attempt.xpEarned} XP</span>
                      <Badge tone={attempt.score >= 70 ? 'success' : 'danger'}>
                        {attempt.score >= 70 ? (lang === 'uz' ? "O'tdi" : "Сдан") : (lang === 'uz' ? "O'tmadi" : "Не сдан")}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {history.length === 0 && (
            <div className="rounded-xl border-2 border-dashed border-theme bg-surface p-10 text-center">
              <p className="text-4xl">🚗</p>
              <p className="mt-3 text-base font-bold text-theme">
                {lang === 'uz' ? "Birinchi testingizni boshlang!" : "Начните первый тест!"}
              </p>
              <p className="mt-1 text-sm text-theme3">
                {lang === 'uz' ? "Mavzuni tanlang va o'qishni boshlang." : "Выберите тему и начните учиться."}
              </p>
              <Link to="/topics" className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 transition-colors">
                {lang === 'uz' ? "Mavzularga o'tish" : "Перейти к темам"} →
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
