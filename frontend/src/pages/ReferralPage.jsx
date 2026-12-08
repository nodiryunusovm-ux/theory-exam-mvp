import { useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';
import { useLang } from '../hooks/useLang';
import { getMyReferralCodeApi, getReferralStatsApi } from '../features/referral/referralApi';
import { getTelegramConfigApi } from '../features/auth/authApi';
import { openExternal } from '../features/telegram/miniApp';

export default function ReferralPage() {
  const { lang } = useLang();
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [botUsername, setBotUsername] = useState(null);

  useEffect(() => {
    Promise.all([getMyReferralCodeApi(), getReferralStatsApi()])
      .then(([, s]) => setStats(s))
      .finally(() => setIsLoading(false));
    getTelegramConfigApi().then((cfg) => setBotUsername(cfg?.botUsername || null));
  }, []);

  // Invite through the bot: the friend presses Start and the code applies.
  const botLink = botUsername && stats?.referralCode ? `https://t.me/${botUsername}?start=${stats.referralCode}` : '';
  const handleTelegramShare = () => {
    const text = lang === 'uz'
      ? "tezzPrava — haydovchilik nazariy imtihoniga tayyorgarlik. Mening havolam orqali kiring va 3 kunlik Premium oling!"
      : 'tezzPrava — подготовка к теории на права. Заходи по моей ссылке и получи 3 дня Premium!';
    openExternal(`https://t.me/share/url?url=${encodeURIComponent(botLink)}&text=${encodeURIComponent(text)}`);
  };

  const shareLink = stats?.referralCode
    ? `${window.location.origin}/register?ref=${stats.referralCode}`
    : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const text = lang === 'uz'
      ? `tezzPrava'da haydovchilik nazariy imtihoniga tayyorgarlik ko'ring! Mening havolam orqali ro'yxatdan o'ting va 3 kunlik Premium oling: ${shareLink}`
      : `Готовься к теории вождения на tezzPrava! Зарегистрируйся по моей ссылке и получи 3 дня Premium: ${shareLink}`;

    if (navigator.share) {
      try { await navigator.share({ text }); } catch { /* user cancelled */ }
    } else {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-theme">
        <Navbar />
        <div className="flex flex-1 items-center justify-center"><Spinner size="lg" /></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-theme">
      <Navbar />
      <main className="flex-1 px-4 py-8 lg:px-6">
        <div className="mx-auto max-w-2xl">

          {/* Header */}
          <div className="mb-6 text-center">
            <p className="text-4xl">🎁</p>
            <h1 className="mt-3 text-2xl font-extrabold text-theme">
              {lang === 'uz' ? "Do'stingizni taklif qiling" : 'Пригласи друга'}
            </h1>
            <p className="mt-2 text-theme2">
              {lang === 'uz'
                ? "Har bir do'st uchun 3 kun Premium — cheklovsiz to'planadi!"
                : 'По 3 дня Premium за каждого друга — накапливается без ограничений!'}
            </p>
          </div>

          {/* Stats row */}
          <div className="mb-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-theme bg-surface p-4 text-center">
              <p className="text-2xl font-extrabold text-primary-500">{stats?.referralCount || 0}</p>
              <p className="mt-0.5 text-xs text-theme3">
                {lang === 'uz' ? "Taklif qilingan do'stlar" : 'Приглашённых друзей'}
              </p>
            </div>
            <div className="rounded-xl border border-theme bg-surface p-4 text-center">
              <p className="text-2xl font-extrabold text-warning-500">{stats?.referralDaysEarned || 0}</p>
              <p className="mt-0.5 text-xs text-theme3">
                {lang === 'uz' ? "Olingan Premium kunlar" : 'Дней Premium заработано'}
              </p>
            </div>
          </div>

          {/* Share card */}
          <div className="rounded-xl border border-theme bg-surface p-6" style={{ boxShadow: 'var(--card-shadow)' }}>
            <label className="mb-2 block text-xs font-semibold text-theme2">
              {lang === 'uz' ? 'Sizning taklif havolangiz' : 'Ваша реферальная ссылка'}
            </label>
            <div className="flex gap-2">
              <input
                readOnly
                value={shareLink}
                className="flex-1 rounded-md border border-theme bg-theme2 px-3 py-2.5 text-sm text-theme outline-none"
                onClick={(e) => e.target.select()}
              />
              <button
                onClick={handleCopy}
                className="shrink-0 rounded-md bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 transition-colors"
              >
                {copied ? (lang === 'uz' ? 'Nusxalandi ✓' : 'Скопировано ✓') : (lang === 'uz' ? 'Nusxalash' : 'Копировать')}
              </button>
            </div>

            {botLink && (
              <button
                onClick={handleTelegramShare}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-[#2AABEE] py-2.5 text-sm font-semibold text-white hover:bg-[#229ED9] transition-colors"
              >
                ✈️ {lang === 'uz' ? "Telegram'da taklif qilish" : 'Пригласить в Telegram'}
              </button>
            )}

            <button
              onClick={handleShare}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-theme py-2.5 text-sm font-semibold text-theme2 hover:bg-surface2 transition-colors"
            >
              📤 {lang === 'uz' ? "Do'stlar bilan ulashish" : 'Поделиться с друзьями'}
            </button>

            {/* Code display */}
            <div className="mt-4 flex items-center justify-center gap-2 rounded-md border border-dashed border-theme bg-theme2 px-4 py-3">
              <span className="text-xs text-theme3">{lang === 'uz' ? 'Kod:' : 'Код:'}</span>
              <span className="font-mono text-lg font-bold tracking-widest text-theme">{stats?.referralCode}</span>
            </div>
          </div>

          {/* How it works */}
          <div className="mt-6 rounded-xl border border-primary-200 bg-primary-500/5 p-5">
            <h3 className="mb-3 text-sm font-bold text-theme">
              {lang === 'uz' ? 'Qanday ishlaydi?' : 'Как это работает?'}
            </h3>
            <div className="space-y-2 text-sm text-theme2">
              {[
                lang === 'uz' ? "1. Havolangizni do'stingizga yuboring" : '1. Отправьте свою ссылку другу',
                lang === 'uz' ? "2. Do'stingiz ro'yxatdan o'tadi va birinchi testni topshiradi" : '2. Друг регистрируется и проходит первый тест',
                lang === 'uz' ? "3. Ikkalangiz ham 3 kunlik Premium olasiz! 🎉" : '3. Вы оба получаете 3 дня Premium! 🎉',
              ].map((step, i) => <p key={i}>{step}</p>)}
            </div>
          </div>

          {/* Invited friends list */}
          {stats?.completed?.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-3 text-base font-bold text-theme">
                {lang === 'uz' ? "Taklif qilingan do'stlar" : 'Приглашённые друзья'}
              </h2>
              <div className="flex flex-col gap-2">
                {stats.completed.map((f, i) => (
                  <div key={i} className="flex items-center justify-between rounded-xl border border-theme bg-surface px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                        {f.name?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-theme">{f.name}</p>
                        <p className="text-xs text-theme3">
                          {new Date(f.completedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Badge tone="success">+{f.daysEarned} {lang === 'uz' ? 'kun' : 'дней'}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {stats?.pendingCount > 0 && (
            <div className="mt-4 rounded-xl border border-warning-300 bg-warning-500/5 px-4 py-3 text-sm text-warning-700">
              ⏳ {stats.pendingCount} {lang === 'uz'
                ? "do'stingiz ro'yxatdan o'tgan, lekin hali birinchi testni topshirmagan"
                : 'друзей зарегистрировались, но ещё не прошли первый тест'}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
