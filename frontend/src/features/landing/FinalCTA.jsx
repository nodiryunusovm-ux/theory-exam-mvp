import { Link } from 'react-router-dom';
import { useLang } from '../../hooks/useLang';

export default function FinalCTA() {
  const { lang } = useLang();
  return (
    <section className="bg-primary-600 py-16">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {lang === 'uz' ? "Bugun tayyorgarlikni boshlang" : "Начните подготовку сегодня"}
        </h2>
        <p className="mt-4 text-primary-200">
          {lang === 'uz' ? "Imtihondan birinchi urinishdayoq o'tishingizga yordam beramiz." : "Поможем сдать с первого раза."}
        </p>
        <Link to="/register" className="mt-8 inline-flex items-center gap-2 rounded-md bg-white px-8 py-3.5 text-base font-bold text-primary-700 hover:bg-primary-50 transition-colors">
          {lang === 'uz' ? "Bepul boshlash" : "Начать бесплатно"} →
        </Link>
      </div>
    </section>
  );
}
