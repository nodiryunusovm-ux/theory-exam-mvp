import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Container from '../components/layout/Container';
import Button from '../components/ui/Button';
import { useLang } from '../hooks/useLang';

export default function PaymentSuccessPage() {
  const { lang } = useLang();
  const navigate = useNavigate();

  // Auto-redirect after 5 seconds
  useEffect(() => {
    const timer = setTimeout(() => navigate('/dashboard'), 5000);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper-dim px-6 text-center">
      <Container className="max-w-md">
        <div className="rounded-card border-2 border-route-400 bg-white p-10 shadow-lift">
          <p className="text-6xl">🎉</p>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">
            {lang === 'uz' ? "To'lov muvaffaqiyatli!" : "Оплата прошла успешно!"}
          </h1>
          <p className="mt-2 text-ink/60">
            {lang === 'uz'
              ? "Premium obunangiz faollashtirildi. Barcha funksiyalar ochildi!"
              : "Ваша Premium подписка активирована. Все функции разблокированы!"}
          </p>

          <div className="my-6 rounded-xl bg-route-50 p-4">
            <p className="font-bold text-route-700">
              ✅ {lang === 'uz' ? "Premium faol — 30 kun" : "Premium активен — 30 дней"}
            </p>
          </div>

          <Button as={Link} to="/dashboard" variant="primary" size="lg" className="w-full">
            {lang === 'uz' ? "Boshqaruv paneliga o'tish" : "Перейти в панель"}
          </Button>

          <p className="mt-4 text-xs text-ink/40">
            {lang === 'uz' ? "5 soniyada avtomatik yo'naltiriladi..." : "Автоматический редирект через 5 секунд..."}
          </p>
        </div>
      </Container>
    </div>
  );
}
