import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from './ui';
import LanguageSwitcher from './LanguageSwitcher';
import NotificationBell from './NotificationBell';
import Logo from '../assets/Logo.png';

function Navbar({ user, onLogout }) {
  const location = useLocation();
  const { t } = useTranslation();

  const navItems = user
    ? user.role === 'host'
      ? [
          { label: t('nav.myStudios'), path: '/my-studios' },
          { label: t('nav.newStudio'), path: '/create-studio' },
          { label: t('nav.bookings'), path: '/bookings', highlight: true },
          { label: t('nav.payouts', 'Payouts'), path: '/host/payouts' },
        ]
      : [
          { label: t('nav.discover'), path: '/discover' },
          { label: t('nav.bookings'), path: '/bookings', highlight: true },
        ]
    : [];

  // Check active - also match /studios/:id as part of "Studios" for hosts, "Discover" for artists
  const isActive = (path) => {
    if (location.pathname === path) return true;
    // Studio detail pages should highlight the parent nav item
    if (location.pathname.startsWith('/studios/')) {
      if (user?.role === 'host' && path === '/my-studios') return true;
      if (user?.role === 'artist' && path === '/discover') return true;
    }
    return false;
  };
  
  const activeIndex = navItems.findIndex((item) => isActive(item.path));

  return (
    <nav className="flex items-center gap-4 py-6">
      {/* Logo */}
      <Link to="/" className="group inline-flex items-center gap-2 shrink-0">
        <img
          src={Logo}
          alt="LYBR"
          className="h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
        />
      </Link>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Navigation links with sliding indicator - centered */}
      {user && navItems.length > 0 && (
        <ul className="hidden sm:flex items-center gap-1 rounded-full border-2 border-dark/10 bg-surface-raised px-2 py-1 relative">
          {/* Sliding background indicator */}
          {activeIndex >= 0 && (
            <li
              className="absolute top-1 bottom-1 bg-dark rounded-full transition-all duration-300 ease-out pointer-events-none"
              style={{
                width: `calc(${100 / navItems.length}% - 4px)`,
                left: `calc(${(activeIndex / navItems.length) * 100}% + 2px)`,
              }}
            />
          )}
          {navItems.map((item, index) => (
            <li key={item.path}>
              <Link
                to={item.path}
                className={`relative z-10 block px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors duration-200 rounded-full text-center whitespace-nowrap ${
                  isActive(item.path)
                    ? 'text-surface'
                    : item.highlight
                    ? 'text-primary hover:text-primary/80'
                    : 'text-muted hover:text-dark'
                }`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* User menu */}
      {user && (
        <div className="flex items-center gap-2 shrink-0">
          <NotificationBell />
          <LanguageSwitcher />
          <Link
            to="/profile"
            className="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-dark/5 transition-colors group"
          >
            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-linear-to-br from-primary to-dark flex items-center justify-center overflow-hidden">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-sm font-bold text-white uppercase">
                  {user.name?.charAt(0) || '?'}
                </span>
              )}
            </div>
            <span className="text-sm font-medium text-muted group-hover:text-dark hidden lg:inline transition-colors">
              {user.name}
            </span>
          </Link>
          <Button variant="ghost" size="sm" onClick={onLogout} className="hidden sm:inline-flex">
            {t('nav.signOut')}
          </Button>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
