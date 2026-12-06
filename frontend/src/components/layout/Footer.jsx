import { Link } from 'react-router-dom';
import { useLang } from '../../hooks/useLang';

export default function Footer() {
  const { lang } = useLang();
  return (
    <footer className="border-t border-theme bg-surface">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-6 py-8 text-sm sm:flex-row sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-600">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M12 3L20 9V21H15V15H9V21H4V9L12 3Z" fill="white"/>
            </svg>
          </div>
          <span className="font-bold text-theme">tezzPrava</span>
        </div>
        <p className="text-theme3">© {new Date().getFullYear()} tezzPrava. {lang === 'uz' ? "Barcha huquqlar himoyalangan." : "Все права защищены."}</p>
        <Link to="/" className="font-medium text-theme2 hover:text-primary-500 transition-colors">
          {lang === 'uz' ? "Yuqoriga qaytish" : "Наверх"} ↑
        </Link>
      </div>
    </footer>
  );
}
