import { useLocation, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import { useLang } from '../hooks/useLang';

import WrongCard from '../features/quiz/WrongCard';

export default function QuizResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, t } = useLang();
  const { result, topicId, mode } = location.state || {};
  const isMistakes = mode === 'mistakes' || !topicId;

  if (!result) { navigate('/topics'); return null; }

  const { score, correctCount, totalQuestions, xpEarned, newXp, newStreak, wrongQuestions = [], passed } = result;

  return (
    <div className="flex min-h-screen flex-col bg-theme">
      <Navbar />
      <main className="flex-1 py-8 px-4">
        <div className="mx-auto max-w-2xl">

          {/* Score */}
          <div className={`rounded-xl border-2 p-8 text-center ${passed ? 'border-success-500 bg-success-500/5' : 'border-danger-400 bg-danger-500/5'}`} style={{ boxShadow: 'var(--card-shadow)' }}>
            <p className="text-5xl">{passed ? '🎉' : '📚'}</p>
            <p className={`mt-4 text-6xl font-extrabold ${passed ? 'text-success-600' : 'text-danger-500'}`}>{score}%</p>
            <p className="mt-2 text-xl font-bold text-theme">
              {passed ? (lang === 'uz' ? "Siz o'tdingiz!" : 'Вы сдали!') : (lang === 'uz' ? "O'qishni davom ettiring" : 'Продолжайте учиться')}
            </p>
            <p className="mt-1 text-theme2">{correctCount} / {totalQuestions} {lang === 'uz' ? "to'g'ri" : 'правильно'}</p>

            <div className="mx-auto mt-6 flex max-w-xs justify-center gap-6 rounded-xl border border-theme bg-surface p-4">
              {[
                { val: `+${xpEarned}`, label: lang === 'uz' ? 'XP to\'plandi' : 'XP заработано', color: 'text-warning-500' },
                { val: newXp?.toLocaleString(), label: lang === 'uz' ? 'Jami XP' : 'Итого XP', color: 'text-primary-500' },
                { val: `${newStreak}🔥`, label: lang === 'uz' ? 'Seriya' : 'Серия', color: 'text-danger-500' },
              ].map((s, i) => (
                <div key={i} className="text-center">
                  <p className={`text-2xl font-extrabold ${s.color}`}>{s.val}</p>
                  <p className="text-xs text-theme3">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-5 flex gap-3">
            <Button as={Link} to={isMistakes ? '/dashboard' : `/topics/${topicId}`} variant="secondary" size="md" className="flex-1">
              {isMistakes ? t('progress.backToDashboard') : (lang === 'uz' ? 'Qayta urinish' : 'Попробовать снова')}
            </Button>
            <Button as={Link} to="/topics" variant="primary" size="md" className="flex-1">
              {lang === 'uz' ? 'Barcha mavzular' : 'Все темы'}
            </Button>
          </div>

          {/* Wrong answers */}
          {wrongQuestions.length > 0 && (
            <div className="mt-10">
              <h2 className="mb-1 text-lg font-bold text-theme">
                {lang === 'uz' ? `Xatolar (${wrongQuestions.length})` : `Ошибки (${wrongQuestions.length})`}
              </h2>
              <p className="mb-5 text-sm text-theme2">
                {lang === 'uz' ? 'Ularni diqqat bilan o\'rganing.' : 'Изучите их внимательно.'}
              </p>
              <div className="flex flex-col gap-6">
                {wrongQuestions.map((q, i) => <WrongCard key={q._id} question={q} number={i + 1} lang={lang} />)}
              </div>
            </div>
          )}

          {wrongQuestions.length === 0 && (
            <div className="mt-8 rounded-xl border border-success-300 bg-success-500/5 p-6 text-center">
              <p className="text-3xl">🏆</p>
              <p className="mt-3 font-bold text-success-700">
                {lang === 'uz' ? "Mukammal natija! Hech qanday xato yo'q." : 'Идеальный результат! Без ошибок.'}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
