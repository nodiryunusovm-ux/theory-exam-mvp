import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLang } from '../../hooks/useLang';
import { useTheme } from '../../hooks/useTheme';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { lang, setLang, t } = useLang();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/'); };

  const navLinks = isAuthenticated ? [
    { to: '/dashboard', label: t('nav.dashboard'), icon: '⊞' },
    { to: '/topics', label: t('nav.topics'), icon: '📚' },
    { to: '/battles', label: t('nav.battles'), icon: '⚔️' },
    ...(user?.subscription === 'premium' ? [{ to: '/exam', label: lang === 'uz' ? 'Imtihon' : 'Экзамен', icon: '🎯' }] : []),
    { to: '/referral', label: lang === 'uz' ? 'Taklif qilish' : 'Пригласить', icon: '🎁' },
  ] : [];

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 nav-bg border-b border-theme">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 lg:px-6">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 3L20 9V21H15V15H9V21H4V9L12 3Z" fill="white"/>
            </svg>
          </div>
          <span className="font-bold text-base tracking-tight text-theme">
            tezzPrava
          </span>
        </Link>

        {/* Desktop nav links */}
        {isAuthenticated && (
          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive(link.to)
                    ? 'bg-primary-600 text-white'
                    : 'text-theme2 hover:bg-surface2 hover:text-theme'
                }`}
              >
                <span className="text-sm">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* Language switcher */}
          <div className="flex items-center rounded-md border border-theme overflow-hidden">
            <button
              onClick={() => setLang('uz')}
              className={`px-2.5 py-1 text-xs font-bold transition-colors ${
                lang === 'uz' ? 'bg-primary-600 text-white' : 'text-theme2 hover:bg-surface2'
              }`}
            >
              UZ
            </button>
            <button
              onClick={() => setLang('ru')}
              className={`px-2.5 py-1 text-xs font-bold transition-colors ${
                lang === 'ru' ? 'bg-primary-600 text-white' : 'text-theme2 hover:bg-surface2'
              }`}
            >
              RU
            </button>
          </div>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-theme text-theme2 hover:bg-surface2 hover:text-theme transition-colors"
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            {isDark ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2"/>
                <path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </button>

          {/* Auth buttons */}
          {isAuthenticated ? (
            <div className="hidden items-center gap-2 lg:flex">
              {user?.subscription !== 'premium' && (
                <Link
                  to="/pricing"
                  className="rounded-md bg-warning-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-warning-600 transition-colors"
                >
                  ✨ Premium
                </Link>
              )}
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="rounded-md border border-danger-500 px-3 py-1.5 text-xs font-bold text-danger-500 hover:bg-danger-50 transition-colors"
                >
                  Admin
                </Link>
              )}
              <div className="flex items-center gap-2 rounded-md border border-theme px-3 py-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
                  {user?.name?.[0]?.toUpperCase()}
                </div>
                <span className="text-sm font-medium text-theme">{user?.name?.split(' ')[0]}</span>
              </div>
              <button
                onClick={handleLogout}
                className="text-sm font-medium text-theme2 hover:text-danger-500 transition-colors"
              >
                {t('nav.logout')}
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 lg:flex">
              <Link to="/login" className="text-sm font-medium text-theme2 hover:text-theme transition-colors px-2">
                {t('nav.login')}
              </Link>
              <Link to="/register" className="rounded-md bg-primary-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-700 transition-colors">
                {t('nav.register')}
              </Link>
            </div>
          )}

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-theme text-theme2 hover:bg-surface2 lg:hidden"
          >
            {mobileOpen ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-theme bg-surface px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
                  isActive(link.to)
                    ? 'bg-primary-600 text-white'
                    : 'text-theme2 hover:bg-surface2'
                }`}
              >
                <span>{link.icon}</span> {link.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <>
                {user?.subscription !== 'premium' && (
                  <Link to="/pricing" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-warning-600">
                    ✨ Premium
                  </Link>
                )}
                <button onClick={() => { handleLogout(); setMobileOpen(false); }} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-danger-500 text-left">
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-theme2">
                  {t('nav.login')}
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-md bg-primary-600 px-3 py-2 text-sm font-medium text-white">
                  {t('nav.register')}
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
