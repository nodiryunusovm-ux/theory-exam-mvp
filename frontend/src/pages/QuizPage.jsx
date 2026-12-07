import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { submitTestApi } from '../features/quiz/quizApi';
import { useLang } from '../hooks/useLang';

import { mediaUrl } from '../services/media';

export default function QuizPage() {
  const { attemptId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { lang } = useLang();

  const { questions = [], topicTitle = '', topicId, mode = 'topic' } = location.state || {};
  // Where the close button and "try again" lead: the topic, or the dashboard for a mistakes test.
  const backPath = mode === 'mistakes' || !topicId ? '/dashboard' : `/topics/${topicId}`;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(null);
  const [correctIndex, setCorrectIndex] = useState(null); // revealed after answer
  const [answers, setAnswers] = useState([]);
  // eslint-disable-next-line react-hooks/purity
  const questionStartTime = useRef(Date.now());
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => { if (questions.length === 0) navigate(mode === 'mistakes' ? '/dashboard' : '/topics'); }, [questions, navigate, mode]);

  const currentQuestion = questions[currentIndex];
  const progress = Math.round((currentIndex / questions.length) * 100);
  const isLastQuestion = currentIndex === questions.length - 1;

  const getQuestionText = (q) => q?.[`text_${lang}`] || q?.text_uz || q?.text || '';
  const getOptionText   = (o) => o?.[`text_${lang}`] || o?.text_uz || o?.text || '';

  // After submitting the last question the server returns wrongQuestions
  // which contain the correctOption index. For intermediate questions we
  // don't have that — we reveal it at the results page. We DO show
  // ✅ / ❌ immediately but only expose the correct index if we have it.
  const handleConfirm = useCallback(async () => {
    if (selectedOption === null || isAnswered) return;

    const timeSpent = Date.now() - questionStartTime.current;
    const newAnswer = { questionId: currentQuestion._id, selectedOption, timeSpent };
    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);
    setIsAnswered(true);

    if (isLastQuestion) {
      setIsSubmitting(true);
      try {
        const result = await submitTestApi(attemptId, updatedAnswers);
        // Find correctOption for the last question from wrongQuestions
        const lastWrong = result.wrongQuestions?.find(
          (w) => w._id?.toString() === currentQuestion._id?.toString()
        );
        setIsCorrect(!lastWrong);
        if (lastWrong) setCorrectIndex(lastWrong.correctOption);

        // Short delay so user sees feedback before navigating
        setTimeout(() => {
          navigate(`/quiz/${attemptId}/results`, { state: { result, topicId, mode } });
        }, lastWrong ? 2500 : 1200);
      } catch {
        navigate(backPath);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // For non-last questions: mark correct/wrong visually
    // We don't know the correct index without hitting the server,
    // so just show ✅/❌ and reveal at results.
    // correctIndex stays null — options stay "selected" coloured only.
    setIsCorrect(null); // unknown until submit — show neutral "answered" state
  }, [selectedOption, isAnswered, currentQuestion, answers, isLastQuestion, attemptId, navigate, topicId, mode, backPath]);

  const handleNext = () => {
    setCurrentIndex((i) => i + 1);
    setSelectedOption(null);
    setIsAnswered(false);
    setIsCorrect(null);
    setCorrectIndex(null);
    questionStartTime.current = Date.now();
  };

  const getOptionClass = (idx) => {
    if (!isAnswered) {
      return idx === selectedOption ? 'option-selected' : 'option-default';
    }
    // After answering:
    if (correctIndex !== null) {
      // We know the correct answer (last question, from server)
      if (idx === correctIndex) return 'option-correct';
      if (idx === selectedOption && idx !== correctIndex) return 'option-wrong';
      return 'option-disabled';
    }
    // We don't know yet — just highlight selected
    if (idx === selectedOption) return 'option-selected';
    return 'option-disabled';
  };

  if (isSubmitting && isLastQuestion) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-theme">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary-500" />
        <p className="font-semibold text-theme">
          {lang === 'uz' ? 'Natija hisoblanmoqda...' : 'Подсчёт результата...'}
        </p>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const explanation_uz = currentQuestion.explanation_uz || '';
  const explanation_ru = currentQuestion.explanation_ru || '';
  const explanation = lang === 'uz' ? explanation_uz : explanation_ru;
  const hasVideo = currentQuestion.video?.url;

  return (
    <div className="flex min-h-screen flex-col bg-theme">
      {/* Header */}
      <header className="sticky top-0 z-50 nav-bg border-b border-theme">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-3">
          <button onClick={() => navigate(backPath)} className="shrink-0 text-theme2 hover:text-theme transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
          <div className="flex-1">
            <div className="progress-track h-2.5">
              <div className="progress-fill h-full transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <span className="shrink-0 text-sm font-bold text-theme2">
            {currentIndex + 1} / {questions.length}
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-4 py-8">
        <div className="w-full max-w-2xl">

          {/* Topic label */}
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-theme3">{topicTitle}</p>

          {/* Question image */}
          {currentQuestion.image?.url && (
            <div className="mb-5 overflow-hidden rounded-xl border border-theme bg-surface">
              <img
                src={mediaUrl(currentQuestion.image.url)}
                alt={currentQuestion.image[`alt_${lang}`] || currentQuestion.image.alt_uz || 'Question image'}
                className="w-full max-h-56 object-contain"
              />
            </div>
          )}

          {/* Question text */}
          <h2 className="text-xl font-bold leading-snug text-theme sm:text-2xl">
            {getQuestionText(currentQuestion)}
          </h2>

          {/* Answer options */}
          <div className="mt-6 flex flex-col gap-3">
            {(currentQuestion.options || currentQuestion.answers || []).map((option, idx) => (
              <button
                key={idx}
                onClick={() => !isAnswered && setSelectedOption(idx)}
                disabled={isAnswered}
                className={`rounded-xl px-5 py-4 text-left text-sm font-medium transition-all duration-150 ${getOptionClass(idx)}`}
              >
                <span className={`mr-3 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                  isAnswered && correctIndex !== null && idx === correctIndex
                    ? 'border-success-500 bg-success-500 text-white'
                    : isAnswered && idx === selectedOption && idx !== correctIndex && correctIndex !== null
                    ? 'border-danger-500 bg-danger-500 text-white'
                    : idx === selectedOption && !isAnswered
                    ? 'border-primary-500 bg-primary-500 text-white'
                    : 'border-current'
                }`}>
                  {['A','B','C','D'][idx]}
                </span>
                {getOptionText(option)}
              </button>
            ))}
          </div>

          {/* Confirm button */}
          {!isAnswered && (
            <Button
              onClick={handleConfirm}
              variant="primary"
              size="lg"
              className="mt-6 w-full"
              disabled={selectedOption === null}
            >
              {lang === 'uz' ? 'Javobni tasdiqlash' : 'Подтвердить ответ'}
            </Button>
          )}

          {/* Feedback after answering (for last question we know correct/wrong) */}
          {isAnswered && isCorrect === true && (
            <div className="mt-5 rounded-xl border border-success-400 bg-success-500/10 p-4">
              <p className="font-bold text-success-700">
                ✅ {lang === 'uz' ? 'To\'g\'ri!' : 'Правильно!'}
              </p>
            </div>
          )}

          {isAnswered && isCorrect === false && correctIndex !== null && (
            <div className="mt-5 rounded-xl border border-danger-400 bg-danger-500/10 p-5">
              <p className="font-bold text-danger-700">
                ❌ {lang === 'uz' ? 'Noto\'g\'ri!' : 'Неверно!'}
              </p>

              {/* Show correct answer */}
              {currentQuestion.options && (
                <div className="mt-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-theme3 mb-1">
                    {lang === 'uz' ? 'To\'g\'ri javob:' : 'Правильный ответ:'}
                  </p>
                  <p className="font-semibold text-success-700">
                    {['A','B','C','D'][correctIndex]}. {getOptionText((currentQuestion.options || [])[correctIndex])}
                  </p>
                </div>
              )}

              {/* Explanation */}
              {explanation && (
                <div className="mt-3 border-t border-danger-200 pt-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-theme3 mb-1">
                    {lang === 'uz' ? 'Tushuntirish:' : 'Объяснение:'}
                  </p>
                  <p className="text-sm leading-relaxed text-theme2">{explanation}</p>
                </div>
              )}

              {/* Video explanation */}
              {hasVideo && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-widest text-theme3">
                    {lang === 'uz' ? '▶ Video tushuntirish' : '▶ Видеообъяснение'}
                    {currentQuestion.video?.duration && (
                      <span className="ml-2 font-normal normal-case text-theme3">
                        ({Math.floor(currentQuestion.video.duration / 60)} {lang === 'uz' ? 'daqiqa' : 'мин'})
                      </span>
                    )}
                  </p>
                  {currentQuestion.video.videoType === 'youtube' ? (
                    <div className="overflow-hidden rounded-xl" style={{ aspectRatio: '16/9' }}>
                      <iframe
                        src={currentQuestion.video.url}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        title="Video explanation"
                      />
                    </div>
                  ) : (
                    <video controls className="w-full rounded-xl" src={mediaUrl(currentQuestion.video.url)} preload="metadata" />
                  )}
                </div>
              )}
            </div>
          )}

          {/* Neutral answered state (non-last questions) */}
          {isAnswered && isCorrect === null && (
            <div className="mt-4 rounded-xl border border-theme bg-surface p-4 text-center">
              <p className="text-sm font-medium text-theme2">
                {lang === 'uz' ? 'Javob qabul qilindi. To\'liq natija oxirida.' : 'Ответ принят. Полные результаты в конце.'}
              </p>
            </div>
          )}

          {/* Next button */}
          {isAnswered && !isLastQuestion && (
            <Button onClick={handleNext} variant="primary" size="lg" className="mt-4 w-full">
              {lang === 'uz' ? 'Keyingi savol →' : 'Следующий вопрос →'}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
