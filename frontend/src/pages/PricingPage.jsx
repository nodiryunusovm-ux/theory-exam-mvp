import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Container from '../components/layout/Container';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import { useLang } from '../hooks/useLang';
import { useAuth } from '../hooks/useAuth';
import { getPaymentInfoApi, getPaymentProvidersApi, paymeCheckoutApi, clickCheckoutApi } from '../features/payment/paymentApi';

const FREE_FEATURES_UZ = [
  "Kuniga 3 ta test",
  "Faqat birinchi 2 ta mavzu",
  "Asosiy statistika",
];
const FREE_FEATURES_RU = [
  "3 теста в день",
  "Только первые 2 темы",
  "Базовый прогресс",
];
const PREMIUM_FEATURES_UZ = [
  "Cheksiz testlar",
  "Barcha mavzular",
  "Bellashuvlar",
  "Haqiqiy imtihon simulyatori",
  "Batafsil tahlil va statistika",
  "Video tushuntirishlar",
];
const PREMIUM_FEATURES_RU = [
  "Безлимитные тесты",
  "Все темы",
  "Соревнования (Battles)",
  "Симулятор реального экзамена",
  "Детальная аналитика и статистика",
  "Видеообъяснения",
];

export default function PricingPage() {
  const { lang } = useLang();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [paymentInfo, setPaymentInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [paying, setPaying] = useState('');
  // Which payment methods are switched on (the server knows if keys are set)
  const [providers, setProviders] = useState({ payme: false, click: false });

  useEffect(() => {
    getPaymentProvidersApi()
      .then((d) => setProviders(d.providers || { payme: false, click: false }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      getPaymentInfoApi()
        .then(setPaymentInfo)
        .finally(() => setIsLoading(false));
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const handlePayme = async () => {
    if (!isAuthenticated) { navigate('/register'); return; }
    setPaying('payme');
    try {
      const { url } = await paymeCheckoutApi();
      window.location.href = url;
    } catch (e) {
      alert(e.message);
      setPaying('');
    }
  };

  const handleClick = async () => {
    if (!isAuthenticated) { navigate('/register'); return; }
    setPaying('click');
    try {
      const { url } = await clickCheckoutApi();
      window.location.href = url;
    } catch (e) {
      alert(e.message);
      setPaying('');
    }
  };

  const isPremium = user?.subscription === 'premium';
  const freeFeatures = lang === 'uz' ? FREE_FEATURES_UZ : FREE_FEATURES_RU;
  const premiumFeatures = lang === 'uz' ? PREMIUM_FEATURES_UZ : PREMIUM_FEATURES_RU;

  return (
    <div className="flex min-h-screen flex-col bg-paper-dim">
      <Navbar />
      <main className="flex-1 py-16">
        <Container className="max-w-4xl">
          {/* Header */}
          <div className="mb-12 text-center">
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
              {lang === 'uz' ? "Narxlar" : "Тарифы"}
            </h1>
            <p className="mt-4 text-lg text-ink/60">
              {lang === 'uz'
                ? "Bepul boshlang. Tayyor bo'lganingizda Premium'ga o'ting."
                : "Начните бесплатно. Обновитесь, когда будете готовы."}
            </p>
          </div>

          {isLoading ? (
            <Spinner size="lg" />
          ) : (
            <div className="grid gap-8 sm:grid-cols-2">
              {/* Free Plan */}
              <div className="rounded-card border-2 border-line bg-surface p-8 shadow-soft">
                <Badge tone="neutral" className="mb-4">
                  {lang === 'uz' ? "Bepul" : "Бесплатно"}
                </Badge>
                <p className="font-display text-4xl font-extrabold text-ink">$0</p>
                <p className="mt-1 text-sm text-ink/50">
                  {lang === 'uz' ? "muddatsiz" : "навсегда"}
                </p>
                <ul className="my-6 space-y-3">
                  {freeFeatures.map((f, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-sm text-ink/70">
                      <CheckIcon className="text-route-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full"
                  disabled
                >
                  {isPremium
                    ? (lang === 'uz' ? "Bepul tarif" : "Бесплатный тариф")
                    : (lang === 'uz' ? "Joriy tarifingiz" : "Ваш текущий тариф")}
                </Button>
              </div>

              {/* Premium Plan */}
              <div className="relative rounded-card border-2 border-signal-500 bg-surface p-8 shadow-lift">
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-pill bg-signal-500 px-4 py-1 text-xs font-bold uppercase tracking-wide text-slate-900">
                  {lang === 'uz' ? "Tavsiya etiladi" : "Рекомендуется"}
                </span>
                <Badge tone="signal" className="mb-4">Premium</Badge>
                <p className="font-display text-4xl font-extrabold text-ink">$4.99</p>
                <p className="mt-1 text-sm text-ink/50">
                  {lang === 'uz' ? "oyiga" : "в месяц"} · ≈ {(62375).toLocaleString()} UZS
                </p>

                {isPremium ? (
                  <div className="my-6 rounded-xl bg-route-50 p-4 text-center">
                    <p className="font-bold text-route-700">
                      ✅ {lang === 'uz' ? "Siz Premium foydalanuvchisiz!" : "Вы Premium пользователь!"}
                    </p>
                    {paymentInfo?.subscriptionExpiresAt && (
                      <p className="mt-1 text-sm text-route-600">
                        {lang === 'uz' ? "Amal qilish muddati:" : "Действует до:"}{' '}
                        {new Date(paymentInfo.subscriptionExpiresAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                ) : (
                  <ul className="my-6 space-y-3">
                    {premiumFeatures.map((f, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm text-ink/70">
                        <CheckIcon className="text-signal-500" />
                        {f}
                      </li>
                    ))}
                  </ul>
                )}

                {!isPremium && (
                  <div className="flex flex-col gap-3">
                    {!providers.payme && !providers.click && (
                      <div className="rounded-xl border border-signal-500/40 bg-signal-50 px-4 py-3 text-center text-sm font-medium text-signal-700">
                        {lang === 'uz'
                          ? "Onlayn to'lov tez orada ishga tushadi. Hozircha barcha bepul imkoniyatlardan foydalaning!"
                          : "Онлайн-оплата скоро заработает. Пока пользуйтесь всеми бесплатными возможностями!"}
                      </div>
                    )}

                    {/* Payme */}
                    {providers.payme && (
                      <button
                        onClick={handlePayme}
                        disabled={!!paying}
                        className="flex w-full items-center justify-center gap-3 rounded-xl border-2 border-[#0094f0] bg-surface px-5 py-3.5 font-semibold text-[#0094f0] transition-all hover:bg-[#0094f0] hover:text-white disabled:opacity-50"
                      >
                        {paying === 'payme' ? (
                          <span className="animate-spin">⏳</span>
                        ) : (
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/>
                          </svg>
                        )}
                        {lang === 'uz' ? "Payme orqali to'lash" : "Оплатить через Payme"}
                      </button>
                    )}

                    {/* Click */}
                    {providers.click && (
                      <button
                        onClick={handleClick}
                        disabled={!!paying}
                        className="flex w-full items-center justify-center gap-3 rounded-xl border-2 border-[#00A859] bg-surface px-5 py-3.5 font-semibold text-[#00A859] transition-all hover:bg-[#00A859] hover:text-white disabled:opacity-50"
                      >
                        {paying === 'click' ? (
                          <span className="animate-spin">⏳</span>
                        ) : (
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-5h2v2h-2zm0-8h2v6h-2z"/>
                          </svg>
                        )}
                        {lang === 'uz' ? "Click orqali to'lash" : "Оплатить через Click"}
                      </button>
                    )}

                    {(providers.payme || providers.click) && (
                    <p className="text-center text-xs text-ink/40">
                      {lang === 'uz'
                        ? "To'lov xavfsiz. Obunani istalgan vaqtda bekor qilish mumkin."
                        : "Оплата безопасна. Подписку можно отменить в любое время."}
                    </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Feature comparison */}
          <div className="mt-16">
            <h2 className="mb-6 text-center font-display text-2xl font-bold text-ink">
              {lang === 'uz' ? "Tariflarni taqqoslash" : "Сравнение планов"}
            </h2>
            <div className="overflow-hidden rounded-card border border-line bg-surface shadow-soft">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper-dim">
                    <th className="px-6 py-4 text-left font-semibold text-ink/60">
                      {lang === 'uz' ? "Imkoniyat" : "Функция"}
                    </th>
                    <th className="px-6 py-4 text-center font-semibold text-ink/60">Free</th>
                    <th className="px-6 py-4 text-center font-semibold text-signal-600">Premium</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[
                    { uz: "Kunlik testlar", ru: "Тесты в день", free: "3", premium: "∞" },
                    { uz: "Mavzular", ru: "Темы", free: "2", premium: "✅" },
                    { uz: "Bellashuvlar", ru: "Баттлы", free: "❌", premium: "✅" },
                    { uz: "Imtihon simulyatori", ru: "Симулятор экзамена", free: "❌", premium: "✅" },
                    { uz: "Video tushuntirishlar", ru: "Видеообъяснения", free: "❌", premium: "✅" },
                    { uz: "Batafsil statistika", ru: "Детальная статистика", free: "❌", premium: "✅" },
                  ].map((row, i) => (
                    <tr key={i}>
                      <td className="px-6 py-3.5 font-medium text-ink">
                        {lang === 'uz' ? row.uz : row.ru}
                      </td>
                      <td className="px-6 py-3.5 text-center text-ink/60">{row.free}</td>
                      <td className="px-6 py-3.5 text-center font-semibold text-signal-600">{row.premium}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}

function CheckIcon({ className = '' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`}>
      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
