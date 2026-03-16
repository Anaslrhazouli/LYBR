import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';
import NotificationBell from './NotificationBell';
import Logo from '../assets/Logo.png';
import { SignOut, Menu, Xmark, Plus, MapLocationDot } from './icons';
import { Button, ConfirmDialog } from './ui';

function Navbar({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const navItems = user
    ? user.role === 'host'
      ? [
          { label: t('nav.myStudios'), path: '/my-studios' },
          { label: t('nav.bookings'), path: '/bookings' },
          { label: t('nav.payouts', 'Payouts'), path: '/host/payouts' },
          { label: t('nav.analytics', 'Analytics'), path: '/host/analytics' },
        ]
      : [
          { label: t('nav.discover'), path: '/discover' },
          { label: t('nav.lists', 'Mes listes'), path: '/lists' },
          { label: t('nav.bookings'), path: '/bookings' },
        ]
    : [
        { label: t('nav.discover'), path: '/discover' },
      ];

  const isActive = (path) => {
    if (location.pathname === path) return true;
    if (location.pathname.startsWith('/studios/')) {
      if (user?.role === 'host' && path === '/my-studios') return true;
      if (user?.role === 'artist' && path === '/discover') return true;
    }
    return false;
  };

  return (
    <>
      {/* Spacer to prevent content jump when navbar becomes fixed */}
      <div className="h-20" />
      
      <nav 
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled || isMobileMenuOpen
            ? 'bg-surface/90 backdrop-blur-md shadow-sm border-b border-dark/5 py-3' 
            : 'bg-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="shrink-0 relative z-50">
            <img
              src={Logo}
              alt="LYBR"
              className="h-8 w-auto object-contain hover:opacity-80 transition-opacity"
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {/* Links */}
            <ul className="flex items-center gap-8">
              {navItems.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`text-sm font-medium transition-colors hover:text-accent ${
                      isActive(item.path) ? 'text-primary font-semibold' : 'text-muted'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            {/* Separator */}
            <div className="h-6 w-px bg-dark/10" />

            {/* Actions */}
            <div className="flex items-center gap-4">
              {user ? (
                <>
                  {user.role === 'host' && (
                    <Link to="/create-studio">
                      <Button variant="primary" size="sm" className="rounded-full! px-4! shadow-lg shadow-primary/20">
                        <Plus className="w-3 h-3 mr-2" />
                        {t('nav.newStudio')}
                      </Button>
                    </Link>
                  )}

                  <div className="flex items-center gap-2 pl-2">
                    {user.role === 'artist' && (
                      <Link
                        to="/map"
                        className="p-2 text-muted hover:text-accent transition-colors rounded-full hover:bg-accent/5"
                      title={t('map.viewOnMap', 'View on Map')}
                    >
                      <MapLocationDot className="w-4 h-4" />
                    </Link>
                  )}
                  <NotificationBell />
                  <LanguageSwitcher />
                </div>

                {/* Profile Dropdown Trigger (simplified) */}
                <div className="flex items-center gap-3 pl-2 group cursor-pointer relative">
                  <Link to="/profile" className="block">
                    <div className="w-9 h-9 rounded-full bg-linear-to-br from-accent to-primary p-0.5 transition-transform group-hover:scale-105">
                      <div className="w-full h-full rounded-full bg-surface overflow-hidden">
                        {user.avatarUrl ? (
                          <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-dark flex items-center justify-center text-white text-xs font-bold uppercase">
                            {user.name?.charAt(0) || '?'}
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                  <button
                    onClick={() => setShowLogoutConfirm(true)}
                    className="p-2 text-muted hover:text-error transition-colors rounded-full hover:bg-error/5"
                    title={t('nav.signOut')}
                  >
                    <SignOut className="w-4 h-4" />
                  </button>
                </div>
                </>
              ) : (
                <>
                  <LanguageSwitcher />
                  <Link to="/auth">
                    <Button variant="primary" size="sm" className="rounded-full! px-4!">
                      {t('auth.signIn')}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden relative z-50 p-2 text-dark"
          >
            {isMobileMenuOpen ? (
              <Xmark className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Menu Overlay - z-40 so it sits BEHIND the navbar (z-50) but covers page content */}
      <div 
        className={`fixed inset-0 bg-[#F2F4F5]/95 backdrop-blur-xl z-40 md:hidden flex flex-col pt-24 px-6 transition-transform duration-300 ${
          isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {user && (
          <div className="flex flex-col gap-6 h-full overflow-y-auto pb-8">
            {/* Profile Header */}
            <div className="flex items-center gap-4 pb-6 border-b border-dark/5">
              <div className="w-12 h-12 rounded-full bg-linear-to-br from-accent to-primary p-0.5">
                <div className="w-full h-full rounded-full bg-white overflow-hidden">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-dark flex items-center justify-center text-white text-sm font-bold uppercase">
                      {user.name?.charAt(0) || '?'}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <h3 className="font-display text-xl text-dark">{user.name}</h3>
                <Link to="/profile" className="text-xs text-accent font-medium hover:underline" onClick={() => setIsMobileMenuOpen(false)}>
                  {t('nav.viewProfile', 'View Profile')}
                </Link>
              </div>
            </div>

            {/* Mobile Links */}
            <ul className="flex flex-col gap-4">
              {navItems.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`text-lg font-medium ${
                      isActive(item.path) ? 'text-accent' : 'text-dark'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              {user.role === 'host' && (
                <li>
                  <Link to="/create-studio" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-2 text-lg font-medium text-dark">
                    <Plus className="w-4 h-4 text-accent" />
                    {t('nav.newStudio')}
                  </Link>
                </li>
              )}
              {user.role === 'artist' && (
                <li>
                  <Link to="/map" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-2 text-lg font-medium text-dark">
                    <MapLocationDot className="w-4 h-4 text-accent" />
                    {t('map.viewOnMap', 'View on Map')}
                  </Link>
                </li>
              )}
            </ul>

            <div className="mt-auto pt-6 space-y-4">
                <div className="flex items-center justify-between py-4 border-t border-dark/5">
                  <span className="text-muted text-sm">{t('settings.language', 'Language')}</span>
                  <LanguageSwitcher />
                </div>
                <Button variant="secondary" className="w-full justify-center" onClick={() => setShowLogoutConfirm(true)}>
                  <SignOut className="w-4 h-4 mr-2" />
                  {t('nav.signOut')}
                </Button>
            </div>
          </div>
        )}
        {!user && (
          <div className="flex flex-col gap-6 h-full overflow-y-auto pb-8">
            <ul className="flex flex-col gap-4">
              {navItems.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`text-lg font-medium ${
                      isActive(item.path) ? 'text-accent' : 'text-dark'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-6 space-y-4">
              <div className="flex items-center justify-between py-4 border-t border-dark/5">
                <span className="text-muted text-sm">{t('settings.language', 'Language')}</span>
                <LanguageSwitcher />
              </div>
              <Link to="/auth" onClick={() => setIsMobileMenuOpen(false)}>
                <Button variant="primary" className="w-full justify-center">
                  {t('auth.signIn')}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
      <ConfirmDialog
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={() => {
          setShowLogoutConfirm(false);
          onLogout();
          navigate('/discover');
        }}
        title={t('confirm.logout')}
      />
    </>
  );
}

export default Navbar;
