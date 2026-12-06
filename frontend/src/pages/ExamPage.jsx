import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { useLang } from '../hooks/useLang';
import { startExamApi, submitExamApi } from '../features/exam/examApi';
import { mediaUrl } from '../services/media';

export default function ExamPage() {
  const { lang } = useLang();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [attemptId, setAttemptId] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { questionId: selectedOption }
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(1800);
  const [error, setError] = useState('');
  const timerRef = useRef(null);

  const handleSubmit = useCallback(async (timedOut = false) => {
    if (isSubmitting || !attemptId) return;
    clearInterval(timerRef.current);
    setIsSubmitting(true);

    const answersArray = questions.map((q) => ({
      questionId: q._id,
      selectedOption: answers[q._id] ?? null,
      timeSpent: 0,
    }));

    try {
      const result = await submitExamApi(attemptId, answersArray, timedOut);
      navigate(`/exam/${attemptId}/results`, { state: { result } });
    } catch (e) {
      setError(e.message);
      setIsSubmitting(false);
    }
  }, [isSubmitting, attemptId, questions, answers, navigate]);

  // Start exam on mount
  useEffect(() => {
    startExamApi()
      .then(({ attemptId: id, questions: qs, timeRemaining: tr, resumed }) => {
        setAttemptId(id);
        setQuestions(qs);
        setTimeRemaining(tr);
        if (resumed) {
          // Show a notice that exam was resumed
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setIsLoading(false));
  }, []);

  // Countdown timer
  useEffect(() => {
    if (isLoading || !attemptId) return;

    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleSubmit(true); // auto-submit on timeout
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [isLoading, attemptId, handleSubmit]);

  const handleSelectOption = (questionId, optionIdx) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const answeredCount = Object.keys(answers).length;
  const isUrgent = timeRemaining <= 300; // last 5 minutes

  if (isLoading) return <Spinner fullScreen label="Starting exam..." />;

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper-dim p-6">
        <p className="text-4xl">❌</p>
        <p className="font-display text-xl font-bold text-ink">{error}</p>
        <Button onClick={() => navigate('/dashboard')} variant="primary">
          {lang === 'uz' ? "Orqaga" : "Назад"}
        </Button>
      </div>
    );
  }

  if (isSubmitting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-asphalt">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-line-dark border-t-signal-500" />
        <p className="font-display text-lg font-semibold text-paper">
          {lang === 'uz' ? "Natija hisoblanmoqda..." : "Подсчёт результата..."}
        </p>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const getQuestionText = (q) => q?.[`text_${lang}`] || q?.text_uz || q?.text || '';
  const getOptionText = (opt) => opt?.[`text_${lang}`] || opt?.text_uz || opt?.text || '';

  return (
    <div className="flex min-h-screen flex-col bg-paper-dim">
      {/* Sticky header */}
      <header className="sticky top-0 z-50 border-b border-line bg-paper shadow-soft">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          {/* Badge */}
          <div className="flex items-center gap-3">
            <span className="rounded-pill bg-stop-100 px-3 py-1 text-xs font-bold text-stop-700">
              🎯 {lang === 'uz' ? "IMTIHON" : "ЭКЗАМЕН"}
            </span>
            <span className="hidden text-sm font-medium text-ink/50 sm:inline">
              {answeredCount}/{questions.length} {lang === 'uz' ? "javob berildi" : "отвечено"}
            </span>
          </div>

          {/* Timer */}
          <div className={`flex items-center gap-2 rounded-pill px-4 py-2 font-mono text-lg font-extrabold transition-colors ${
            isUrgent ? 'bg-stop-500 text-white' : 'bg-asphalt text-signal-500'
          }`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="shrink-0">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/>
              <path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            {formatTime(timeRemaining)}
          </div>

          {/* Submit */}
          <Button
            onClick={() => {
              if (confirm(lang === 'uz'
                ? `${answeredCount}/${questions.length} savolga javob berildi. Imtihonni topshirasizmi?`
                : `Отвечено ${answeredCount}/${questions.length} вопросов. Завершить экзамен?`
              )) handleSubmit(false);
            }}
            variant="primary"
            size="sm"
          >
            {lang === 'uz' ? "Topshirish" : "Завершить"}
          </Button>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 bg-line">
          <div
            className="h-full bg-signal-500 transition-all duration-300"
            style={{ width: `${(answeredCount / questions.length) * 100}%` }}
          />
        </div>
      </header>

      <main className="flex flex-1 gap-6 p-6">
        {/* Question navigation sidebar */}
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-24 rounded-card border border-line bg-surface p-4 shadow-soft">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-ink/40">
              {lang === 'uz' ? "Savollar" : "Вопросы"}
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((q, idx) => {
                const isAnswered = answers[q._id] !== undefined;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                      isCurrent
                        ? 'bg-asphalt text-signal-500'
                        : isAnswered
                        ? 'bg-route-100 text-route-700'
                        : 'bg-paper-dim text-ink/50 hover:bg-line'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 space-y-1.5 text-xs text-ink/50">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-route-100" />
                {lang === 'uz' ? "Javob berildi" : "Отвечено"}
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-paper-dim border border-line" />
                {lang === 'uz' ? "Javob berilmadi" : "Не отвечено"}
              </div>
            </div>
          </div>
        </aside>

        {/* Question area */}
        <div className="flex-1">
          <div className="rounded-card border border-line bg-surface p-6 shadow-soft">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-ink/40">
                {lang === 'uz' ? "Savol" : "Вопрос"} {currentIndex + 1} / {questions.length}
              </span>
              {answers[currentQuestion?._id] !== undefined && (
                <span className="rounded-pill bg-route-100 px-2 py-0.5 text-xs font-bold text-route-700">
                  ✓ {lang === 'uz' ? "Javob berildi" : "Отвечено"}
                </span>
              )}
            </div>

            <h2 className="font-display text-xl font-bold leading-snug text-ink sm:text-2xl">
              {getQuestionText(currentQuestion)}
            </h2>

            {currentQuestion?.image?.url && (
              <img
                src={mediaUrl(currentQuestion.image.url)}
                alt={currentQuestion.image[`alt_${lang}`] || currentQuestion.image.alt_uz || "Question"}
                className="my-4 max-h-56 w-full rounded-xl object-contain"
              />
            )}

            <div className="mt-6 flex flex-col gap-3">
              {currentQuestion?.options.map((opt, idx) => {
                const isSelected = answers[currentQuestion._id] === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectOption(currentQuestion._id, idx)}
                    className={`rounded-xl px-5 py-4 text-left text-sm font-medium transition-all duration-150 ${
                      isSelected
                        ? 'border-2 border-signal-500 bg-signal-50 text-ink'
                        : 'border-2 border-line bg-surface text-ink hover:border-signal-300 hover:bg-signal-50/50'
                    }`}
                  >
                    <span className={`mr-3 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      isSelected ? 'border-signal-500 bg-signal-500 text-white' : 'border-current'
                    }`}>
                      {['A', 'B', 'C', 'D'][idx]}
                    </span>
                    {getOptionText(opt)}
                  </button>
                );
              })}
            </div>

            {/* Navigation */}
            <div className="mt-6 flex items-center justify-between">
              <Button
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                variant="outline"
                size="sm"
                disabled={currentIndex === 0}
              >
                ← {lang === 'uz' ? "Oldingi" : "Назад"}
              </Button>

              {currentIndex < questions.length - 1 ? (
                <Button
                  onClick={() => setCurrentIndex((i) => i + 1)}
                  variant="primary"
                  size="sm"
                >
                  {lang === 'uz' ? "Keyingi" : "Далее"} →
                </Button>
              ) : (
                <Button
                  onClick={() => handleSubmit(false)}
                  variant="primary"
                  size="sm"
                >
                  {lang === 'uz' ? "Topshirish ✓" : "Завершить ✓"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
