import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import { useLang } from '../hooks/useLang';
import { useAuth } from '../hooks/useAuth';
import { getMyBattlesApi, createBattleApi, getLeaderboardApi } from '../features/battles/battlesApi';
import { getTopicsApi } from '../features/topics/topicsApi';

export default function BattlesPage() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [battles, setBattles] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [topics, setTopics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    Promise.all([getMyBattlesApi(), getLeaderboardApi(), getTopicsApi()])
      .then(([b, lb, tp]) => { setBattles(b); setLeaderboard(lb); setTopics(tp); })
      .finally(() => setIsLoading(false));
  }, []);

  const handleCreate = async () => {
    if (!selectedTopic) return;
    setCreating(true);
    try {
      const battle = await createBattleApi(selectedTopic);
      setBattles((p) => [battle, ...p]);
      setShowCreate(false); setSelectedTopic('');
    } catch (e) { alert(e.message); }
    finally { setCreating(false); }
  };

  const handleCopy = (code) => {
    navigator.clipboard.writeText(`${window.location.origin}/battles/join/${code}`);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const handleJoin = () => { const c = joinCode.trim().toUpperCase(); if (c) navigate(`/battles/join/${c}`); };

  const getTopicName = (tp) => tp?.[`title_${lang}`] || tp?.title_uz || tp?.title || '';

  const getBattleStatus = (b) => {
    if (b.status === 'waiting') return { label: t('battles.waiting'), tone: 'neutral' };
    if (b.status === 'active') return { label: t('battles.active'), tone: 'primary' };
    if (b.winner?._id === user?._id) return { label: t('battles.won'), tone: 'success' };
    if (b.winner && b.winner._id !== user?._id) return { label: t('battles.lost'), tone: 'danger' };
    return { label: t('battles.draw'), tone: 'neutral' };
  };

  return (
    <div className="flex min-h-screen flex-col bg-theme">
      <Navbar />
      <main className="flex-1 px-4 py-8 lg:px-6">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-theme">⚔️ {t('battles.title')}</h1>
              <p className="mt-1 text-sm text-theme2">{t('battles.subtitle')}</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <div className="flex gap-2">
                <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="A3F7B2C1" maxLength={8}
                  className="w-28 rounded-md border border-theme bg-surface px-3 py-2 text-xs font-mono font-bold uppercase text-theme outline-none focus:border-primary-500" />
                <Button onClick={handleJoin} variant="secondary" size="sm">{t('battles.acceptBattle')}</Button>
              </div>
              <Button onClick={() => setShowCreate(true)} variant="primary" size="sm">{t('battles.newBattle')}</Button>
            </div>
          </div>

          {/* Create form */}
          {showCreate && (
            <div className="mb-6 rounded-xl border border-primary-300 bg-primary-500/5 p-5">
              <h3 className="mb-3 font-bold text-theme">{t('battles.createBattle')}</h3>
              <div className="flex flex-wrap gap-3">
                <select value={selectedTopic} onChange={(e) => setSelectedTopic(e.target.value)}
                  className="flex-1 rounded-md border border-theme bg-surface px-3 py-2 text-sm text-theme outline-none focus:border-primary-500">
                  <option value="">{t('battles.selectTopic')}</option>
                  {topics.map((tp) => <option key={tp._id} value={tp._id}>{getTopicName(tp)}</option>)}
                </select>
                <Button onClick={handleCreate} variant="primary" disabled={!selectedTopic || creating}>
                  {creating ? t('common.loading') : t('battles.createBattle')}
                </Button>
                <Button onClick={() => setShowCreate(false)} variant="ghost">{t('common.cancel')}</Button>
              </div>
              <p className="mt-2 text-xs text-theme3">{t('battles.questions10')}</p>
            </div>
          )}

          {isLoading ? <Spinner size="lg" /> : (
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Battles list */}
              <div className="lg:col-span-2 flex flex-col gap-3">
                {battles.length === 0 ? (
                  <div className="rounded-xl border-2 border-dashed border-theme bg-surface p-12 text-center">
                    <p className="text-4xl">⚔️</p>
                    <p className="mt-3 font-bold text-theme">{t('battles.noBattles')}</p>
                    <p className="mt-1 text-sm text-theme2">{t('battles.noBattlesDesc')}</p>
                  </div>
                ) : battles.map((battle) => {
                  const status = getBattleStatus(battle);
                  const isCreator = battle.creator?._id === user?._id;
                  const opponent = isCreator ? battle.opponent : battle.creator;
                  return (
                    <div key={battle._id} className="rounded-xl border border-theme bg-surface p-4" style={{ boxShadow: 'var(--card-shadow)' }}>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge tone={status.tone}>{status.label}</Badge>
                            <span className="text-sm font-semibold text-theme">{getTopicName(battle.topic)}</span>
                          </div>
                          <p className="mt-1 text-xs text-theme3">
                            {t('battles.vs')} {opponent?.name || t('battles.waitingForOpponent')}
                          </p>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          {battle.status === 'waiting' && (
                            <Button size="sm" variant="secondary" onClick={() => handleCopy(battle.inviteCode)}>
                              {copiedCode === battle.inviteCode ? t('battles.copied') : t('battles.copyLink')}
                            </Button>
                          )}
                          {battle.status === 'active' && (
                            <Button size="sm" variant="primary" onClick={() => navigate(`/battles/${battle._id}/quiz`)}>
                              {t('battles.startBattle')} →
                            </Button>
                          )}
                          {battle.status === 'completed' && (
                            <Button size="sm" variant="secondary" onClick={() => navigate(`/battles/${battle._id}/results`)}>
                              {t('battles.battleResults')}
                            </Button>
                          )}
                        </div>
                      </div>
                      {battle.status === 'waiting' && (
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-theme bg-theme2 px-3 py-2">
                          <span className="font-mono text-sm font-bold tracking-widest text-theme">{battle.inviteCode}</span>
                          <span className="text-xs text-theme3">— {t('battles.inviteLink')}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Leaderboard */}
              <div className="rounded-xl border border-theme bg-surface" style={{ boxShadow: 'var(--card-shadow)' }}>
                <div className="border-b border-theme px-4 py-3">
                  <h2 className="font-bold text-theme">🏆 {lang === 'uz' ? "Reyting" : "Рейтинг"}</h2>
                </div>
                <div className="divide-y divide-theme">
                  {leaderboard.map((player, idx) => (
                    <div key={player._id} className="flex items-center gap-3 px-4 py-3">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                        idx === 0 ? 'bg-warning-500/20 text-warning-600' :
                        idx === 1 ? 'bg-surface2 text-theme2' :
                        idx === 2 ? 'bg-danger-500/10 text-danger-500' : 'text-theme3'
                      }`}>{idx + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className={`truncate text-sm font-semibold ${player._id === user?._id ? 'text-primary-500' : 'text-theme'}`}>
                          {player.name}{player._id === user?._id && ' 👈'}
                        </p>
                        <p className="text-xs text-theme3">{lang === 'uz' ? "Daraja" : "Уровень"} {player.level} · {player.streak}🔥</p>
                      </div>
                      <span className="text-xs font-bold text-warning-500">{player.xp.toLocaleString()} XP</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
