import { useLocation, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { useLang } from '../hooks/useLang';

export default function BattleResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLang();

  const { result } = location.state || {};

  if (!result) {
    navigate('/battles');
    return null;
  }

  const { score, correctCount, waitingForOpponent } = result;

  return (
    <div className="flex min-h-screen flex-col bg-theme">
      <Navbar />
      <main className="flex-1 py-10 px-4">
        <div className="mx-auto max-w-lg">

          {waitingForOpponent ? (
            <div className="rounded-xl border border-theme bg-surface p-10 text-center" style={{ boxShadow: 'var(--card-shadow)' }}>
              <div className="mx-auto flex h-16 w-16 animate-pulse items-center justify-center rounded-full bg-primary-500/10 text-3xl">
                ⚔️
              </div>
              <h1 className="mt-6 text-2xl font-extrabold text-theme">
                {t('battles.waitingForOpponent')}
              </h1>
              <p className="mt-2 text-theme2">
                {t('battles.yourScore')}: <span className="font-bold text-theme">{score}%</span>
              </p>
              <p className="mt-1 text-sm text-theme3">
                {correctCount} {t('results.correct')}
              </p>

              <div className="mt-6 rounded-xl bg-theme2 p-4">
                <p className="text-4xl font-extrabold text-primary-500">{score}%</p>
                <p className="mt-1 text-sm text-theme3">{t('battles.yourScore')}</p>
              </div>

              <div className="mt-6 flex gap-3">
                <Button as={Link} to="/battles" variant="primary" className="flex-1">
                  {t('battles.title')}
                </Button>
                <Button as={Link} to="/topics" variant="secondary" className="flex-1">
                  {t('nav.topics')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="rounded-xl border-2 border-primary-400 bg-surface p-8 text-center" style={{ boxShadow: 'var(--card-shadow-hover)' }}>
                <p className="text-5xl">🏆</p>
                <h1 className="mt-4 text-3xl font-extrabold text-theme">
                  {t('battles.battleResults')}
                </h1>

                <div className="mt-6 rounded-xl bg-theme2 p-6">
                  <p className="text-5xl font-extrabold text-primary-500">{score}%</p>
                  <p className="mt-2 text-sm text-theme3">
                    {correctCount} {t('results.correct')}
                  </p>
                </div>

                <div className="mt-4 flex justify-center gap-3">
                  <Badge tone="warning">+{score >= 70 ? 150 : 30} XP</Badge>
                  <Badge tone={score >= 70 ? 'success' : 'danger'}>
                    {score >= 70 ? t('battles.won') : t('battles.lost')}
                  </Badge>
                </div>
              </div>

              <div className="flex gap-3">
                <Button as={Link} to="/battles" variant="primary" size="lg" className="flex-1">
                  {t('battles.title')}
                </Button>
                <Button as={Link} to="/topics" variant="secondary" size="lg" className="flex-1">
                  {t('nav.topics')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
