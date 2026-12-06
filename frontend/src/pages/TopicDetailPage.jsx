import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';
import { getTopicApi } from '../features/topics/topicsApi';
import { startTestApi } from '../features/quiz/quizApi';
import { useLang } from '../hooks/useLang';

import { mediaUrl } from '../services/media';

export default function TopicDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const [topic, setTopic] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState('');
  const [limitReached, setLimitReached] = useState(false);

  useEffect(() => {
    getTopicApi(id).then(setTopic).catch((e) => setError(e.message)).finally(() => setIsLoading(false));
  }, [id]);

  const handleStart = async () => {
    setIsStarting(true);
    try {
      const { attemptId, questions, topicTitle } = await startTestApi(id);
      navigate(`/quiz/${attemptId}`, { state: { questions, topicTitle, topicId: id } });
    } catch (e) {
      if (e.code === 'DAILY_LIMIT') {
        setLimitReached(true);
        setError(lang === 'uz'
          ? "Bepul tarifda kuniga 3 ta test yechish mumkin. Cheksiz testlar uchun Premium'ga o'ting."
          : 'В бесплатном тарифе 3 теста в день. Для безлимитных тестов перейдите на Премиум.');
      } else {
        setError(e.message);
      }
      setIsStarting(false);
    }
  };

  if (isLoading) return (
    <div className="flex min-h-screen flex-col bg-theme">
      <Navbar />
      <div className="flex flex-1 items-center justify-center"><Spinner size="lg" /></div>
    </div>
  );

  const title = topic?.[`title_${lang}`] || topic?.title_uz || '';
  const description = topic?.[`description_${lang}`] || topic?.description_uz || '';

  return (
    <div className="flex min-h-screen flex-col bg-theme">
      <Navbar />
      <main className="flex-1 px-4 py-8 lg:px-6">
        <div className="mx-auto max-w-4xl">
          <button onClick={() => navigate('/topics')} className="mb-6 flex items-center gap-1.5 text-sm font-medium text-theme2 hover:text-theme transition-colors">
            ← {t('topicDetail.allTopics')}
          </button>

          {error && (
            <div className="mb-4 rounded-xl border border-danger-300 bg-danger-500/5 px-4 py-3 text-sm text-danger-600">
              {error}
              {limitReached && (
                <button
                  onClick={() => navigate('/pricing')}
                  className="ml-2 font-semibold underline hover:no-underline"
                >
                  {lang === 'uz' ? "Tariflarni ko'rish" : 'Посмотреть тарифы'}
                </button>
              )}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left: topic info */}
            <div className="lg:col-span-2">
              {/* Thumbnail */}
              {topic?.thumbnailUrl ? (
                <div className="overflow-hidden rounded-xl border border-theme" style={{ boxShadow: 'var(--card-shadow)' }}>
                  <img src={mediaUrl(topic.thumbnailUrl)} alt={title} className="w-full max-h-64 object-cover" />
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center rounded-xl border-2 border-dashed border-theme bg-surface">
                  <span className="text-5xl opacity-20">🚗</span>
                </div>
              )}

              <div className="mt-5">
                <h1 className="text-2xl font-extrabold tracking-tight text-theme sm:text-3xl">{title}</h1>
                <p className="mt-3 leading-relaxed text-theme2">{description}</p>

                {/* Info note about per-question videos */}
                <div className="mt-4 rounded-xl border border-primary-200 bg-primary-500/5 p-4">
                  <p className="text-sm text-primary-600">
                    💡 {lang === 'uz'
                      ? 'Har bir noto\'g\'ri javob uchun video tushuntirish ko\'rsatiladi.'
                      : 'Видеообъяснение показывается для каждого неправильного ответа.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Right: start card */}
            <div>
              <div className="sticky top-20 rounded-xl border border-theme bg-surface p-6" style={{ boxShadow: 'var(--card-shadow)' }}>
                <h2 className="font-bold text-theme">{t('topicDetail.readyTitle')}</h2>
                <p className="mt-1.5 text-sm text-theme2">{t('topicDetail.readyDescNoVideo')}</p>

                <div className="my-5 space-y-2.5 text-sm text-theme2">
                  {[
                    { icon: '📝', text: t('topicDetail.questions20') },
                    { icon: '⭐', text: `${t('topicDetail.earnXP')} ${20 * 10 + 50 + 100} XP` },
                    { icon: '⏱️', text: t('topicDetail.noTimeLimit') },
                    { icon: '🎯', text: t('topicDetail.passMark') },
                    { icon: '🎬', text: lang === 'uz' ? 'Video tushuntirish har bir savolda' : 'Видео для каждого вопроса' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <span>{item.icon}</span> {item.text}
                    </div>
                  ))}
                </div>

                <div className="mb-4 flex items-center justify-between rounded-lg border border-theme bg-theme2 px-3 py-2">
                  <span className="text-xs text-theme3">{t('topicDetail.questionsInBank')}</span>
                  <Badge tone="primary">{topic?.questionCount}</Badge>
                </div>

                <Button onClick={handleStart} variant="primary" size="lg" className="w-full"
                  disabled={isStarting || !topic?.questionCount}>
                  {isStarting ? t('topicDetail.loading') : t('topicDetail.startQuiz')}
                </Button>

                {!topic?.questionCount && (
                  <p className="mt-2 text-center text-xs text-theme3">{t('topicDetail.noQuestions')}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
