import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { useLang } from '../hooks/useLang';
import { getBattleQuestionsApi, submitBattleApi } from '../features/battles/battlesApi';
import { mediaUrl } from '../services/media';

export default function BattleQuizPage() {
  const { battleId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t, lang } = useLang();

  const [questions, setQuestions] = useState(location.state?.questions || []);
  const [topicTitle, setTopicTitle] = useState(location.state?.topicTitle || '');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [answers, setAnswers] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(questions.length === 0);
  const [timer, setTimer] = useState(0);
  // eslint-disable-next-line react-hooks/purity
  const questionStartTime = useRef(Date.now());
  const timerRef = useRef(null);

  // Load questions if not passed via state
  useEffect(() => {
    if (questions.length === 0) {
      getBattleQuestionsApi(battleId)
        .then(({ battle, questions: qs }) => {
          setQuestions(qs);
          setTopicTitle(battle.topic?.[`title_${lang}`] || battle.topic?.title_uz || '');
        })
        .catch(() => navigate('/battles'))
        .finally(() => setIsLoading(false));
    }
  }, [battleId, questions.length, lang, navigate]);

  // Global timer
  useEffect(() => {
    timerRef.current = setInterval(() => setTimer((s) => s + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const currentQuestion = questions[currentIndex];
  const progress = (currentIndex / questions.length) * 100;
  const isLastQuestion = currentIndex === questions.length - 1;

  const getQuestionText = (q) => q?.[`text_${lang}`] || q?.text_uz || q?.text || '';
  const getOptionText = (opt) => opt?.[`text_${lang}`] || opt?.text_uz || opt?.text || '';

  const handleConfirm = useCallback(async () => {
    if (selectedOption === null || isAnswered) return;
    const timeSpent = Date.now() - questionStartTime.current;
    const newAnswer = { questionId: currentQuestion._id, selectedOption, timeSpent };
    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);
    setIsAnswered(true);

    if (isLastQuestion) {
      clearInterval(timerRef.current);
      setIsSubmitting(true);
      try {
        const result = await submitBattleApi(battleId, updatedAnswers);
        navigate(`/battles/${battleId}/results`, { state: { result } });
      } catch {
        navigate('/battles');
      }
    }
  }, [selectedOption, isAnswered, currentQuestion, answers, isLastQuestion, battleId, navigate]);

  const handleNext = () => {
    setCurrentIndex((i) => i + 1);
    setSelectedOption(null);
    setIsAnswered(false);
    questionStartTime.current = Date.now();
  };

  const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-asphalt">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-line-dark border-t-signal-500" />
      </div>
    );
  }

  if (isSubmitting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-asphalt gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-line-dark border-t-signal-500" />
        <p className="font-display text-lg font-semibold text-paper">{t('quiz.calculating')}</p>
      </div>
    );
  }

  if (!currentQuestion) return null;

  return (
    <div className="flex min-h-screen flex-col bg-paper-dim">
      {/* Top bar */}
      <header className="border-b border-line bg-paper px-6 py-4">
        <div className="mx-auto flex max-w-2xl items-center gap-4">
          <button
            onClick={() => navigate('/battles')}
            className="shrink-0 text-ink/40 hover:text-ink"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>

          {/* Progress bar */}
          <div className="flex-1">
            <div className="h-3 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-signal-500 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Timer */}
          <div className="flex items-center gap-1.5 rounded-pill bg-asphalt px-3 py-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-signal-500">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
              <path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span className="font-mono text-sm font-bold text-signal-500">{formatTime(timer)}</span>
          </div>

          <span className="shrink-0 text-sm font-bold text-ink/50">
            {currentIndex + 1}/{questions.length}
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-4 py-8">
        <div className="w-full max-w-2xl">
          {/* Battle badge */}
          <div className="mb-3 flex items-center gap-2">
            <span className="rounded-pill bg-stop-100 px-3 py-1 text-xs font-bold text-stop-700">
              ⚔️ BATTLE
            </span>
            <p className="text-xs font-bold uppercase tracking-widest text-ink/40">{topicTitle}</p>
          </div>

          {/* Question */}
          <h2 className="font-display text-xl font-bold leading-snug text-ink sm:text-2xl">
            {getQuestionText(currentQuestion)}
          </h2>

          {currentQuestion.image?.url && (
            <img
              src={mediaUrl(currentQuestion.image.url)}
              alt={currentQuestion.image[`alt_${lang}`] || currentQuestion.image.alt_uz || "Question"}
              className="my-5 max-h-56 w-full rounded-xl object-contain"
            />
          )}

          {/* Options */}
          <div className="mt-6 flex flex-col gap-3">
            {currentQuestion.options.map((option, idx) => {
              let style = 'border-2 border-line bg-surface text-ink hover:border-signal-500 hover:bg-signal-50';
              if (!isAnswered && idx === selectedOption) style = 'border-2 border-signal-500 bg-signal-50 text-ink';
              if (isAnswered && idx === selectedOption) style = 'border-2 border-asphalt bg-asphalt text-paper';
              if (isAnswered && idx !== selectedOption) style = 'border-2 border-line bg-surface text-ink/30';

              return (
                <button
                  key={idx}
                  onClick={() => !isAnswered && setSelectedOption(idx)}
                  disabled={isAnswered}
                  className={`rounded-xl px-5 py-4 text-left text-sm font-medium transition-all duration-150 ${style}`}
                >
                  <span className="mr-3 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                    {['A', 'B', 'C', 'D'][idx]}
                  </span>
                  {getOptionText(option)}
                </button>
              );
            })}
          </div>

          {!isAnswered && (
            <Button
              onClick={handleConfirm}
              variant="primary"
              size="lg"
              className="mt-6 w-full"
              disabled={selectedOption === null}
            >
              {t('quiz.confirmAnswer')}
            </Button>
          )}

          {isAnswered && (
            <div className="mt-4 rounded-xl border border-line bg-surface p-4 text-center">
              <p className="font-medium text-ink/60">{t('quiz.answerRecorded')}</p>
            </div>
          )}

          {isAnswered && !isLastQuestion && (
            <Button onClick={handleNext} variant="primary" size="lg" className="mt-4 w-full">
              {t('quiz.nextQuestion')}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
