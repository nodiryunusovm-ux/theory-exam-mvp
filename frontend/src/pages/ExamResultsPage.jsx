import { useLocation, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Container from '../components/layout/Container';
import Button from '../components/ui/Button';
import { useLang } from '../hooks/useLang';
import { useAuth } from '../hooks/useAuth';

import { mediaUrl } from '../services/media';

export default function ExamResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang } = useLang();
  const { user } = useAuth();

  const { result } = location.state || {};
  if (!result) { navigate('/dashboard'); return null; }

  const {
    score, correctCount, totalQuestions, passed,
    xpEarned, newXp, timedOut, timeUsedSeconds,
    wrongQuestions = [],
  } = result;

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper-dim">
      <Navbar />
      <main className="flex-1 py-10">
        <Container className="max-w-2xl">

          {/* Result card */}
          <div className={`rounded-card border-2 p-8 text-center shadow-lift ${
            passed ? 'border-route-400 bg-route-50' : 'border-stop-300 bg-stop-50'
          }`}>
            <p className="text-6xl">{passed ? '🎉' : timedOut ? '⏰' : '📚'}</p>

            <p className={`mt-4 font-display text-6xl font-extrabold ${
              passed ? 'text-route-600' : 'text-stop-600'
            }`}>
              {score}%
            </p>

            <p className="mt-2 font-display text-2xl font-bold text-ink">
              {timedOut
                ? (lang === 'uz' ? "Vaqt tugadi!" : "Время вышло!")
                : passed
                ? (lang === 'uz' ? "Siz o'tdingiz!" : "Вы сдали!")
                : (lang === 'uz' ? "O'qishni davom ettiring" : "Продолжайте учиться")}
            </p>

            <p className="mt-1 text-ink/60">
              {correctCount} / {totalQuestions} {lang === 'uz' ? "to'g'ri" : "правильно"}
            </p>

            {/* Stats */}
            <div className="mx-auto mt-6 flex max-w-sm flex-wrap justify-center gap-4">
              <div className="text-center">
                <p className="font-display text-2xl font-extrabold text-signal-500">+{xpEarned}</p>
                <p className="text-xs font-bold uppercase tracking-widest text-ink/50">XP</p>
              </div>
              <div className="h-8 w-px bg-line self-center" />
              <div className="text-center">
                <p className="font-display text-2xl font-extrabold text-lane-500">
                  {formatTime(timeUsedSeconds || 0)}
                </p>
                <p className="text-xs font-bold uppercase tracking-widest text-ink/50">
                  {lang === 'uz' ? "Vaqt" : "Время"}
                </p>
              </div>
              <div className="h-8 w-px bg-line self-center" />
              <div className="text-center">
                <p className="font-display text-2xl font-extrabold text-ink">
                  {newXp?.toLocaleString()}
                </p>
                <p className="text-xs font-bold uppercase tracking-widest text-ink/50">
                  {lang === 'uz' ? "Jami XP" : "Итого XP"}
                </p>
              </div>
            </div>

            {/* Certificate for passing */}
            {passed && (
              <div className="mt-6 rounded-xl border-2 border-dashed border-route-400 bg-surface p-5">
                <p className="font-display text-lg font-bold text-route-700">
                  🏆 {lang === 'uz' ? "Muvaffaqiyatli topshirdingiz!" : "Успешно сдан!"}
                </p>
                <p className="mt-1 text-sm text-route-600">
                  {lang === 'uz'
                    ? `${user?.name} — ${new Date().toLocaleDateString('uz-UZ')}`
                    : `${user?.name} — ${new Date().toLocaleDateString('ru-RU')}`}
                </p>
                <p className="mt-1 text-xs text-route-500">
                  {lang === 'uz'
                    ? `Natija: ${score}% (${correctCount}/${totalQuestions})`
                    : `Результат: ${score}% (${correctCount}/${totalQuestions})`}
                </p>
              </div>
            )}

            {/* Pass mark info */}
            <p className="mt-3 text-xs text-ink/40">
              {lang === 'uz' ? "O'tish bali: 70% (14/20)" : "Проходной балл: 70% (14/20)"}
            </p>
          </div>

          {/* Actions */}
          <div className="mt-6 flex gap-3">
            <Button as={Link} to="/exam" variant="outline" size="lg" className="flex-1">
              {lang === 'uz' ? "Qayta urinish" : "Попробовать снова"}
            </Button>
            <Button as={Link} to="/dashboard" variant="primary" size="lg" className="flex-1">
              Dashboard
            </Button>
          </div>

          {/* Wrong answers */}
          {wrongQuestions.length > 0 && (
            <div className="mt-10">
              <h2 className="font-display text-xl font-bold text-ink">
                {lang === 'uz'
                  ? `Xatolarni ko'rib chiqing (${wrongQuestions.length})`
                  : `Разбор ошибок (${wrongQuestions.length})`}
              </h2>
              <p className="mt-1 text-sm text-ink/60">
                {lang === 'uz'
                  ? "Ularni diqqat bilan o'rganing — haqiqiy imtihonda aynan shular qoqintiradi."
                  : "Изучите их внимательно — именно они сбивают на реальном экзамене."}
              </p>

              <div className="mt-5 flex flex-col gap-6">
                {wrongQuestions.map((q, i) => (
                  <WrongCard key={q._id} question={q} number={i + 1} lang={lang} />
                ))}
              </div>
            </div>
          )}

          {wrongQuestions.length === 0 && passed && (
            <div className="mt-8 rounded-card border border-route-200 bg-route-50 p-6 text-center">
              <p className="text-3xl">🏆</p>
              <p className="mt-3 font-display text-lg font-bold text-route-700">
                {lang === 'uz' ? "Mukammal natija! Hech qanday xato yo'q." : "Идеальный результат! Без единой ошибки."}
              </p>
            </div>
          )}
        </Container>
      </main>
    </div>
  );
}

function WrongCard({ question, number, lang }) {
  const text = question[`text_${lang}`] || question.text_uz || question.text || '';
  const explanation = question[`explanation_${lang}`] || question.explanation_uz || question.explanation || '';

  return (
    <div className="rounded-card border border-stop-200 bg-surface p-5 shadow-soft">
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stop-100 text-xs font-bold text-stop-700">
          {number}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-ink">{text}</p>

          {question.image?.url && (
            <img
              src={mediaUrl(question.image.url)}
              alt={question.image[`alt_${lang}`] || question.image.alt_uz || 'Q'}
              className="mt-3 max-h-40 w-full rounded-lg object-contain"
            />
          )}

          <div className="mt-3 flex flex-col gap-1.5">
            {question.options?.map((opt, idx) => {
              const optText = opt[`text_${lang}`] || opt.text_uz || opt.text || '';
              let style = 'border border-line bg-paper-dim text-ink/50';
              if (idx === question.correctOption) style = 'border border-route-400 bg-route-50 text-route-700 font-semibold';
              if (idx === question.selectedOption && idx !== question.correctOption) style = 'border border-stop-400 bg-stop-50 text-stop-700 line-through';
              return (
                <div key={idx} className={`rounded-lg px-4 py-2 text-sm ${style}`}>
                  <span className="mr-2 font-bold">{['A','B','C','D'][idx]}.</span>
                  {optText}
                  {idx === question.correctOption && <span className="ml-2 text-xs">✓ {lang === 'uz' ? "To'g'ri" : "Верно"}</span>}
                  {idx === question.selectedOption && idx !== question.correctOption && <span className="ml-2 text-xs">✗ {lang === 'uz' ? "Sizning javobingiz" : "Ваш ответ"}</span>}
                </div>
              );
            })}
          </div>

          {explanation && (
            <div className="mt-3 rounded-xl bg-lane-50 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-lane-600">
                {lang === 'uz' ? "Tushuntirish" : "Объяснение"}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink/80">{explanation}</p>
            </div>
          )}

          {question.video?.url && (
            <div className="mt-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-ink/40">
                {lang === 'uz' ? "Video tushuntirish" : "Видеообъяснение"}
              </p>
              {question.video.videoType === 'youtube' ? (
                <div className="overflow-hidden rounded-xl" style={{ aspectRatio: '16/9' }}>
                  <iframe
                    src={question.video.url}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={question.video[`title_${lang}`] || question.video.title_uz || 'Video explanation'}
                  />
                </div>
              ) : (
                <video controls className="w-full rounded-xl" src={mediaUrl(question.video.url)} preload="metadata" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
