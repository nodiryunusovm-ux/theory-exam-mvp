import { useLocation, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import { useLang } from '../hooks/useLang';

const API_BASE = 'http://localhost:5000';

export default function QuizResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang } = useLang();
  const { result, topicId } = location.state || {};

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
                { val: `+${xpEarned}`, label: lang === 'uz' ? 'XP ishlandi' : 'XP заработано', color: 'text-warning-500' },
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
            <Button as={Link} to={`/topics/${topicId}`} variant="secondary" size="md" className="flex-1">
              {lang === 'uz' ? 'Qayta urinish' : 'Попробовать снова'}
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

function WrongCard({ question: q, number, lang }) {
  const text = q[`text_${lang}`] || q.text_uz || q.text || '';
  const explanation = q[`explanation_${lang}`] || q.explanation_uz || q.explanation || '';
  const options = q.options || q.answers || [];

  return (
    <div className="rounded-xl border border-theme bg-surface p-5" style={{ boxShadow: 'var(--card-shadow)' }}>
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-danger-100 text-xs font-bold text-danger-700">
          {number}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-theme">{text}</p>

          {/* Question image */}
          {q.image?.url && (
            <img
              src={`${API_BASE}${q.image.url}`}
              alt={q.image[`alt_${lang}`] || q.image.alt_uz || 'Question'}
              className="mt-3 max-h-48 w-full rounded-xl object-contain border border-theme"
            />
          )}

          {/* Options with correct/wrong highlight */}
          <div className="mt-4 flex flex-col gap-1.5">
            {options.map((opt, idx) => {
              const optText = opt[`text_${lang}`] || opt.text_uz || opt.text || '';
              let cls = 'border border-theme bg-surface2 text-theme2';
              if (idx === q.correctOption) cls = 'border border-success-500 bg-success-500/10 font-semibold text-success-700';
              if (idx === q.selectedOption && idx !== q.correctOption) cls = 'border border-danger-400 bg-danger-500/10 text-danger-600 line-through';
              return (
                <div key={idx} className={`rounded-lg px-4 py-2.5 text-sm ${cls}`}>
                  <span className="mr-2 font-bold">{['A','B','C','D'][idx]}.</span>
                  {optText}
                  {idx === q.correctOption && (
                    <span className="ml-2 text-xs">✓ {lang === 'uz' ? "To'g'ri javob" : 'Верный ответ'}</span>
                  )}
                  {idx === q.selectedOption && idx !== q.correctOption && (
                    <span className="ml-2 text-xs">✗ {lang === 'uz' ? 'Sizning javobingiz' : 'Ваш ответ'}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Explanation */}
          {explanation && (
            <div className="mt-4 rounded-xl border border-primary-200 bg-primary-500/5 p-4">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-widest text-primary-500">
                {lang === 'uz' ? 'Tushuntirish' : 'Объяснение'}
              </p>
              <p className="text-sm leading-relaxed text-theme2">{explanation}</p>
            </div>
          )}

          {/* Video explanation */}
          {q.video?.url && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-theme3">
                {lang === 'uz' ? '▶ Video tushuntirish' : '▶ Видеообъяснение'}
                {q.video.duration && (
                  <span className="ml-2 font-normal normal-case">
                    ({Math.floor(q.video.duration / 60)} {lang === 'uz' ? 'daqiqa' : 'мин'})
                  </span>
                )}
              </p>
              {q.video.videoType === 'youtube' ? (
                <div className="overflow-hidden rounded-xl" style={{ aspectRatio: '16/9' }}>
                  <iframe
                    src={q.video.url}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={q.video[`title_${lang}`] || q.video.title_uz || 'Video explanation'}
                  />
                </div>
              ) : (
                <video controls className="w-full rounded-xl"
                  src={`${API_BASE}${q.video.url}`} preload="metadata" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
