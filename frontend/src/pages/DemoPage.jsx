import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import WrongCard from '../features/quiz/WrongCard';
import { startDemoApi, checkDemoAnswerApi, saveDemoResult } from '../features/demo/demoApi';
import { useAuth } from '../hooks/useAuth';
import { useLang } from '../hooks/useLang';
import { fmt } from '../i18n/fmt';
import { mediaUrl } from '../services/media';

const LETTERS = ['A', 'B', 'C', 'D'];

/**
 * Demo test for visitors without an account: ~10 random questions with
 * instant feedback, then the score and an invitation to register.
 */
export default function DemoPage() {
  const { isAuthenticated } = useAuth();
  const { t, lang } = useLang();

  // loading | quiz | result | unavailable | expired | error
  const [phase, setPhase] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [token, setToken] = useState('');
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null); // check result for the current question
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState([]); // [{ question, selectedOption, ...check }]
  const topRef = useRef(null);

  const start = useCallback(async () => {
    setPhase('loading');
    setIndex(0);
    setSelected(null);
    setFeedback(null);
    setResults([]);
    try {
      const data = await startDemoApi();
      setToken(data.token);
      setQuestions(data.questions);
      setPhase('quiz');
    } catch (e) {
      if (e.code === 'DEMO_UNAVAILABLE') setPhase('unavailable');
      else { setErrorMessage(e.message); setPhase('error'); }
    }
  }, []);

  useEffect(() => { start(); }, [start]);

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const textOf = (o) => o?.[`text_${lang}`] || o?.text_uz || o?.text || '';

  const handleCheck = async () => {
    if (selected === null || feedback || checking) return;
    setChecking(true);
    try {
      const check = await checkDemoAnswerApi(token, question._id, selected);
      setFeedback(check);
      setResults((prev) => [...prev, { question, selectedOption: selected, ...check }]);
    } catch (e) {
      if (e.code === 'DEMO_EXPIRED') setPhase('expired');
      else { setErrorMessage(e.message); setPhase('error'); }
    } finally {
      setChecking(false);
    }
  };

  const handleNext = () => {
    if (isLast) {
      const correct = results.filter((r) => r.isCorrect).length;
      saveDemoResult(correct, questions.length);
      setPhase('result');
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
      setFeedback(null);
    }
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const optionClass = (idx) => {
    if (!feedback) return idx === selected ? 'option-selected' : 'option-default';
    if (idx === feedback.correctOption) return 'option-correct';
    if (idx === selected) return 'option-wrong';
    return 'option-disabled';
  };

  // ── Simple full-screen states ──────────────────────────────────────────
  if (phase === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-theme">
        <Spinner size="lg" />
        <p className="font-semibold text-theme">{t('demo.loading')}</p>
      </div>
    );
  }

  if (phase !== 'quiz' && phase !== 'result') {
    const content = {
      unavailable: { icon: '🛠️', title: t('demo.unavailableTitle'), desc: t('demo.unavailableDesc') },
      expired: { icon: '⏰', title: t('demo.expired'), desc: '' },
      error: { icon: '⚠️', title: t('demo.errorTitle'), desc: errorMessage },
    }[phase];
    return (
      <div className="flex min-h-screen flex-col bg-theme">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <div className="w-full max-w-md rounded-xl border border-theme bg-surface p-8 text-center" style={{ boxShadow: 'var(--card-shadow)' }}>
            <p className="text-4xl">{content.icon}</p>
            <h1 className="mt-4 text-xl font-bold text-theme">{content.title}</h1>
            {content.desc && <p className="mt-2 text-sm text-theme2">{content.desc}</p>}
            <div className="mt-6 flex flex-col gap-3">
              {phase !== 'unavailable' && (
                <Button onClick={start} variant="primary" size="md">{t('demo.retry')}</Button>
              )}
              <Button as={Link} to={isAuthenticated ? '/dashboard' : '/register'} variant={phase === 'unavailable' ? 'primary' : 'secondary'} size="md">
                {isAuthenticated ? t('demo.toDashboard') : t('demo.registerFree')}
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ── Result ─────────────────────────────────────────────────────────────
  if (phase === 'result') {
    const total = questions.length;
    const correct = results.filter((r) => r.isCorrect).length;
    const score = total ? Math.round((correct / total) * 100) : 0;
    const tone = score >= 90 ? 'great' : score >= 70 ? 'good' : 'low';
    const wrong = results.filter((r) => !r.isCorrect).map((r) => ({
      ...r.question,
      options: r.question.options,
      selectedOption: r.selectedOption,
      correctOption: r.correctOption,
      explanation: r.explanation,
      explanation_uz: r.explanation_uz,
      explanation_ru: r.explanation_ru,
      video: r.video,
    }));

    return (
      <div ref={topRef} className="flex min-h-screen flex-col bg-theme">
        <Navbar />
        <main className="flex-1 px-4 py-8">
          <div className="mx-auto max-w-2xl">
            <div
              className={`rounded-xl border-2 p-8 text-center ${tone === 'low' ? 'border-danger-400 bg-danger-500/5' : 'border-success-500 bg-success-500/5'}`}
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <p className="text-5xl">{tone === 'great' ? '🏆' : tone === 'good' ? '👍' : '📚'}</p>
              <p className={`mt-4 text-6xl font-extrabold ${tone === 'low' ? 'text-danger-500' : 'text-success-600'}`}>{score}%</p>
              <p className="mt-2 text-theme2">{fmt(t('demo.resultOf'), { correct, total })}</p>
              <p className="mt-3 text-lg font-bold text-theme">
                {t(tone === 'great' ? 'demo.verdictGreat' : tone === 'good' ? 'demo.verdictGood' : 'demo.verdictLow')}
              </p>
            </div>

            {/* The hook: what an account adds */}
            <div className="mt-5 rounded-xl border border-primary-300 bg-primary-500/5 p-6">
              <h2 className="text-lg font-bold text-theme">{t('demo.hookTitle')}</h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-theme2">
                {['hook1', 'hook2', 'hook3', 'hook4'].map((k) => (
                  <li key={k} className="flex items-start gap-2">
                    <span className="text-success-600">✓</span>
                    <span>{t(`demo.${k}`)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Button as={Link} to={isAuthenticated ? '/dashboard' : '/register'} variant="primary" size="lg" className="flex-1">
                  {isAuthenticated ? t('demo.toDashboard') : t('demo.hookCta')} →
                </Button>
                <Button onClick={start} variant="secondary" size="lg" className="flex-1">
                  {t('demo.tryAgain')}
                </Button>
              </div>
            </div>

            {wrong.length > 0 ? (
              <div className="mt-10">
                <h2 className="mb-5 text-lg font-bold text-theme">{fmt(t('demo.reviewTitle'), { n: wrong.length })}</h2>
                <div className="flex flex-col gap-6">
                  {wrong.map((q, i) => <WrongCard key={q._id} question={q} number={i + 1} lang={lang} />)}
                </div>
              </div>
            ) : (
              <div className="mt-8 rounded-xl border border-success-300 bg-success-500/5 p-6 text-center">
                <p className="font-bold text-success-700">{t('demo.perfect')}</p>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ── Quiz ───────────────────────────────────────────────────────────────
  const progress = Math.round(((index + (feedback ? 1 : 0)) / questions.length) * 100);
  const explanation = feedback ? (feedback[`explanation_${lang}`] || feedback.explanation_uz || feedback.explanation || '') : '';
  const options = question?.options || [];

  return (
    <div ref={topRef} className="flex min-h-screen flex-col bg-theme">
      <header className="sticky top-0 z-50 nav-bg border-b border-theme">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-3">
          <Link to="/" className="shrink-0 text-sm font-semibold text-theme2 hover:text-theme transition-colors" aria-label={t('demo.exit')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </Link>
          <div className="flex-1">
            <div className="progress-track h-2.5">
              <div className="progress-fill h-full transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <span className="shrink-0 text-sm font-bold text-theme2">{index + 1} / {questions.length}</span>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-4 py-8">
        <div className="w-full max-w-2xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-theme3">
            {t('demo.title')} · {t('demo.badge')}
          </p>

          {question?.image?.url && (
            <div className="mb-5 overflow-hidden rounded-xl border border-theme bg-surface">
              <img
                src={mediaUrl(question.image.url)}
                alt={question.image[`alt_${lang}`] || question.image.alt_uz || ''}
                className="w-full max-h-56 object-contain"
              />
            </div>
          )}

          <h1 className="text-xl font-bold leading-snug text-theme sm:text-2xl">{textOf(question)}</h1>

          <div className="mt-6 flex flex-col gap-3">
            {options.map((option, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => !feedback && setSelected(idx)}
                disabled={Boolean(feedback) || checking}
                className={`rounded-xl px-5 py-4 text-left text-sm font-medium transition-all duration-150 ${optionClass(idx)}`}
              >
                <span className="mr-3 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                  {LETTERS[idx]}
                </span>
                {textOf(option)}
              </button>
            ))}
          </div>

          {!feedback && (
            <Button onClick={handleCheck} variant="primary" size="lg" className="mt-6 w-full" disabled={selected === null || checking}>
              {checking ? t('demo.checking') : t('demo.check')}
            </Button>
          )}

          {feedback?.isCorrect && (
            <div className="mt-5 rounded-xl border border-success-400 bg-success-500/10 p-4">
              <p className="font-bold text-success-700">✅ {t('demo.correct')}</p>
            </div>
          )}

          {feedback && !feedback.isCorrect && (
            <div className="mt-5 rounded-xl border border-danger-400 bg-danger-500/10 p-5">
              <p className="font-bold text-danger-700">❌ {t('demo.wrong')}</p>
              <p className="mt-3 text-xs font-bold uppercase tracking-widest text-theme3">{t('demo.correctAnswer')}</p>
              <p className="mt-1 font-semibold text-success-700">
                {LETTERS[feedback.correctOption]}. {textOf(options[feedback.correctOption])}
              </p>
              {explanation && (
                <div className="mt-3 border-t border-danger-200 pt-3">
                  <p className="mb-1 text-xs font-bold uppercase tracking-widest text-theme3">{t('demo.explanation')}</p>
                  <p className="text-sm leading-relaxed text-theme2">{explanation}</p>
                </div>
              )}
            </div>
          )}

          {feedback && (
            <Button onClick={handleNext} variant="primary" size="lg" className="mt-4 w-full">
              {isLast ? t('demo.finish') : t('demo.next')}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
