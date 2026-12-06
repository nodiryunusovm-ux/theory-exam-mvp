import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Container from '../components/layout/Container';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import { useLang } from '../hooks/useLang';
import { useAuth } from '../hooks/useAuth';
import { getBattleByCodeApi, joinBattleApi } from '../features/battles/battlesApi';

export default function JoinBattlePage() {
  const { code } = useParams();
  const { t, lang } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [battle, setBattle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getBattleByCodeApi(code)
      .then(setBattle)
      .catch((e) => setError(e.message))
      .finally(() => setIsLoading(false));
  }, [code]);

  const handleJoin = async () => {
    setIsJoining(true);
    try {
      const { battle: updated, questions } = await joinBattleApi(code);
      navigate(`/battles/${updated._id}/quiz`, {
        state: { questions, topicTitle: updated.topic?.title_uz || updated.topic?.title },
      });
    } catch (e) {
      setError(e.message);
      setIsJoining(false);
    }
  };

  const handleStartAsCreator = () => {
    navigate(`/battles/${battle._id}/quiz`, {
      state: { topicTitle: battle.topic?.[`title_${lang}`] || battle.topic?.title_uz },
    });
  };

  const getTopicName = (topic) => topic?.[`title_${lang}`] || topic?.title_uz || topic?.title || '';

  if (isLoading) return <Spinner fullScreen />;

  return (
    <div className="flex min-h-screen flex-col bg-paper-dim">
      <Navbar />
      <main className="flex flex-1 items-center justify-center py-10 px-4">
        <Container className="max-w-md">
          {error ? (
            <div className="rounded-card border border-stop-300 bg-stop-50 p-8 text-center shadow-soft">
              <p className="text-4xl">❌</p>
              <p className="mt-4 font-display text-xl font-bold text-stop-700">{error}</p>
              <Button onClick={() => navigate('/battles')} variant="outline" className="mt-6">
                {t('common.back')}
              </Button>
            </div>
          ) : (
            <div className="rounded-card border border-line bg-surface p-8 text-center shadow-soft">
              <p className="text-5xl">⚔️</p>
              <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">
                {t('battles.title')}
              </h1>

              <div className="my-6 rounded-xl bg-paper-dim p-4">
                <p className="text-sm text-ink/50">{t('topics.title')}</p>
                <p className="mt-1 font-display text-lg font-bold text-ink">
                  {getTopicName(battle?.topic)}
                </p>
                <p className="mt-2 text-sm text-ink/50">
                  {t('battles.questions10')} · {t('battles.vs')} {battle?.creator?.name}
                </p>
              </div>

              <Badge tone={battle?.status === 'waiting' ? 'neutral' : 'signal'} className="mb-6">
                {battle?.status === 'waiting' ? t('battles.waiting') : t('battles.active')}
              </Badge>

              {/* Creator — already in battle, go to quiz */}
              {battle?.creator?._id === user?._id && battle?.status === 'active' && (
                <Button onClick={handleStartAsCreator} variant="primary" size="lg" className="w-full">
                  {t('battles.startBattle')} →
                </Button>
              )}

              {/* Opponent — join the battle */}
              {battle?.creator?._id !== user?._id && battle?.status === 'waiting' && (
                <Button
                  onClick={handleJoin}
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={isJoining}
                >
                  {isJoining ? t('common.loading') : t('battles.acceptBattle')} ⚔️
                </Button>
              )}

              {battle?.status === 'waiting' && battle?.creator?._id === user?._id && (
                <p className="text-sm text-ink/50">{t('battles.waitingForOpponent')}</p>
              )}

              {battle?.status === 'completed' && (
                <Button
                  onClick={() => navigate(`/battles/${battle._id}/results`)}
                  variant="primary"
                  size="lg"
                  className="w-full"
                >
                  {t('battles.battleResults')}
                </Button>
              )}
            </div>
          )}
        </Container>
      </main>
    </div>
  );
}
