import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';
import { getTopicsApi } from '../features/topics/topicsApi';
import { useLang } from '../hooks/useLang';

const API_BASE = 'http://localhost:5000';

export default function TopicsPage() {
  const { t, lang } = useLang();
  const [topics, setTopics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getTopicsApi().then(setTopics).catch((e) => setError(e.message)).finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-theme">
      <Navbar />
      <main className="flex-1 px-4 py-8 lg:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-theme sm:text-3xl">{t('topics.title')}</h1>
            <p className="mt-2 text-sm text-theme2">{t('topics.subtitle')}</p>
          </div>

          {isLoading && <div className="flex justify-center py-16"><Spinner size="lg" /></div>}
          {error && <div className="rounded-xl border border-danger-300 bg-danger-500/5 px-4 py-3 text-sm text-danger-600">{error}</div>}

          {!isLoading && !error && topics.length === 0 && (
            <div className="rounded-xl border-2 border-dashed border-theme bg-surface p-12 text-center">
              <p className="text-4xl">📚</p>
              <h2 className="mt-4 font-bold text-theme">{t('topics.noTopics')}</h2>
              <p className="mt-2 text-sm text-theme2">{t('topics.noTopicsDesc')}</p>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic) => {
              const title = topic[`title_${lang}`] || topic.title_uz || topic.title || '';
              const description = topic[`description_${lang}`] || topic.description_uz || topic.description || '';
              return (
                <Link key={topic._id} to={`/topics/${topic._id}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-theme bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-primary-500/50"
                  style={{ boxShadow: 'var(--card-shadow)' }}>
                  {/* Thumbnail */}
                  <div className="relative h-40 overflow-hidden bg-theme2">
                    {topic.thumbnailUrl ? (
                      <img src={`${API_BASE}${topic.thumbnailUrl}`} alt={title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <span className="text-5xl opacity-30">🚗</span>
                      </div>
                    )}
                    {topic.videoUrl && (
                      <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                        ▶ {t('topics.videoLesson')}
                      </span>
                    )}
                  </div>
                  {/* Content */}
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-bold text-theme">{title}</h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-theme2 line-clamp-2">{description}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <Badge tone="neutral">{topic.questionCount} {t('topics.questions')}</Badge>
                      <span className="flex items-center gap-1 text-xs font-semibold text-primary-500 group-hover:gap-2 transition-all">
                        {t('topics.start')} →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
