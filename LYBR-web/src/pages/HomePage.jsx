import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';
import LogoWhite from '../assets/Logotypes blanc@4x.png';
import LogoDark from '../assets/Logo.png';
import WebMockup from '../assets/mockuper-Photoroom.png';
import MobileMockup from '../assets/iMockup - iPhone 15 Pro Max.png';
import StudioImage from '../assets/DSCF9183-Avec-accentuation-Bruit-1536x1024.jpg';

import {
  MusicNote, Microphone, CalendarPlus,
  CreditCard, Shield, Star,
  Headphones, ChevronRight, Check,
  ArrowRight, Search, LocationDot, Heart,
  CircleXmark, Euro, Menu, Xmark, ChevronDown,
  ChevronUp, TrendUp, Calendar, Lock, CheckCircle, Bell,
  Lightbulb
} from '../components/icons';

// --- Constants ---
const CITIES = ['Paris', 'Lyon', 'Marseille', 'Toulouse', 'Bordeaux', 'Nice', 'Nantes', 'Strasbourg', 'Lille', 'Montpellier'];

const TESTIMONIALS = [
  { name: 'Yasmine B.', initials: 'YB', role: 'Artiste Rap', city: 'Lyon', rating: 5, color: '#FB350E' },
  { name: 'Thomas L.', initials: 'TL', role: 'Producteur', city: 'Paris', rating: 5, color: '#29235C' },
  { name: 'Sophie M.', initials: 'SM', role: 'Hote Studio', city: 'Marseille', rating: 5, color: '#10B981' },
  { name: 'Karim D.', initials: 'KD', role: 'Beatmaker', city: 'Bordeaux', rating: 4, color: '#FB350E' },
];

const MARQUEE_ITEMS = [
  { icon: Headphones, key: 'beatmakers' },
  { icon: Microphone, key: 'labels' },
  { icon: MusicNote, key: 'artists' },
  { icon: Star, key: 'engineers' },
];

const HERO_ROTATION_KEYS = ['line1', 'line2', 'line3', 'line4'];
const FAQ_COUNT = 5;
const COMPARISON_COUNT = 5;

// --- Scroll Reveal Hook ---
function useScrollReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) entry.target.classList.add('revealed');
    }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return ref;
}

function Reveal({ children, delay = 0, className = "" }) {
  const ref = useScrollReveal();
  return (
    <div ref={ref} className={`reveal-element ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

// --- Animated Counter ---
function AnimatedCounter({ end, suffix = "", duration = 2000 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const counted = useRef(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !counted.current) {
        counted.current = true;
        const startTime = performance.now();
        const animate = (now) => {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.round(eased * end));
          if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }
    }, { threshold: 0.3 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end, duration]);
  return <span ref={ref}>{count}{suffix}</span>;
}

// --- Background with parallax + grain ---
function BackgroundGlows({ scrollY }) {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-[var(--landing-bg)]">
      <div className="absolute top-[-15%] left-[10%] w-[50vw] h-[50vh] bg-[var(--landing-glow-purple)] rounded-full blur-[180px] opacity-[0.4]" style={{ transform: `translateY(${scrollY * 0.03}px)` }} />
      <div className="absolute top-[-5%] right-[5%] w-[40vw] h-[45vh] bg-[var(--landing-glow-red)] rounded-full blur-[200px] opacity-[0.12]" style={{ transform: `translateY(${scrollY * 0.05}px)` }} />
      <div className="absolute top-[35%] left-[40%] w-[35vw] h-[35vw] bg-[var(--landing-glow-purple)] rounded-full blur-[220px] opacity-[0.2]" style={{ transform: `translateY(${scrollY * 0.02}px)` }} />
      <div className="absolute top-[65%] right-[15%] w-[30vw] h-[30vw] bg-[var(--landing-glow-red)] rounded-full blur-[180px] opacity-[0.1]" style={{ transform: `translateY(${scrollY * -0.04}px)` }} />
      <div className="absolute -bottom-[10%] left-[20%] w-[60vw] h-[50vw] bg-[var(--landing-glow-purple)] rounded-full blur-[200px] opacity-[0.25]" style={{ transform: `translateY(${scrollY * -0.02}px)` }} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--landing-dot-color)_1px,transparent_0)] bg-[size:48px_48px]" />
      <div className="absolute inset-0 grain-overlay" style={{ opacity: 'var(--landing-grain-opacity)' }} />
    </div>
  );
}

// --- Language Toggle ---
function LandingLanguageToggle() {
  const { i18n } = useTranslation();
  const isFr = i18n.language === 'fr';
  return (
    <button
      onClick={() => i18n.changeLanguage(isFr ? 'en' : 'fr')}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--landing-border)] bg-[var(--landing-surface-raised)] text-[var(--landing-text-muted)] text-xs font-medium hover:bg-[var(--landing-surface-hover)] transition-all"
      aria-label="Change language"
    >
      <span className={isFr ? 'text-[var(--landing-text)] font-bold' : ''}>FR</span>
      <span className="text-[var(--landing-text-faint)]">/</span>
      <span className={!isFr ? 'text-[var(--landing-text)] font-bold' : ''}>EN</span>
    </button>
  );
}

// --- Theme Toggle ---
function ThemeToggle({ theme, setTheme }) {
  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="relative w-14 h-7 rounded-full border border-[var(--landing-border)] bg-[var(--landing-surface-raised)] transition-all hover:bg-[var(--landing-surface-hover)] flex items-center px-1"
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <div className={`w-5 h-5 rounded-full transition-all duration-300 flex items-center justify-center text-[10px] ${
        theme === 'dark'
          ? 'translate-x-0 bg-[#29235C] text-white'
          : 'translate-x-7 bg-[#FB350E] text-white'
      }`}>
        {theme === 'dark' ? '●' : '○'}
      </div>
    </button>
  );
}

// --- Notification Toast ---
function NotificationToast({ t }) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (dismissed) return;
    const showTimer = setTimeout(() => setVisible(true), 4000);
    const hideTimer = setTimeout(() => setVisible(false), 10000);
    return () => { clearTimeout(showTimer); clearTimeout(hideTimer); };
  }, [dismissed]);
  if (dismissed) return null;
  return (
    <div className={`fixed bottom-6 right-6 z-[55] transition-all duration-500 ${visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0 pointer-events-none'}`}>
      <div className="bg-[var(--landing-card-bg)] backdrop-blur-xl border border-[var(--landing-border)] rounded-2xl p-4 pr-10 shadow-[0_16px_48px_rgba(0,0,0,0.3)] max-w-xs relative">
        <button onClick={() => { setVisible(false); setDismissed(true); }} className="absolute top-3 right-3 text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors" aria-label="Close">
          <Xmark className="w-3.5 h-3.5" />
        </button>
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-[var(--landing-text)] mb-0.5">{t('landing.toast.title')}</div>
            <div className="text-xs text-[var(--landing-text-muted)]">{t('landing.toast.message')}</div>
            <div className="text-[10px] text-[var(--landing-text-dim)] mt-1">{t('landing.toast.time')}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Back to Top ---
function BackToTop({ visible }) {
  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={`fixed bottom-6 left-6 z-[55] w-10 h-10 rounded-full bg-[var(--landing-surface-raised)] border border-[var(--landing-border)] backdrop-blur-xl flex items-center justify-center text-[var(--landing-text-muted)] hover:text-[var(--landing-text)] hover:bg-[var(--landing-surface-hover)] transition-all duration-300 ${visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none'}`}
      aria-label="Back to top"
    >
      <ChevronUp className="w-4 h-4" />
    </button>
  );
}

// --- Dark Skeleton for Landing ---
function LandingStudioSkeleton() {
  return (
    <div className="bg-[var(--landing-surface-raised)] p-[1px] rounded-2xl overflow-hidden">
      <div className="bg-[var(--landing-card-bg)] rounded-2xl overflow-hidden">
        <div className="h-44 bg-[var(--landing-surface-raised)] landing-skeleton-shimmer relative overflow-hidden" />
        <div className="p-4 space-y-3">
          <div className="h-4 w-3/4 bg-[var(--landing-surface-raised)] rounded-md landing-skeleton-shimmer relative overflow-hidden" />
          <div className="flex justify-between">
            <div className="h-3 w-1/3 bg-[var(--landing-surface)] rounded-md landing-skeleton-shimmer relative overflow-hidden" />
            <div className="h-3 w-1/4 bg-[var(--landing-surface)] rounded-md landing-skeleton-shimmer relative overflow-hidden" />
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Landing Studio Card ---
function LandingStudioCard({ studio, t }) {
  const avgRating = studio.reviews?.length
    ? (studio.reviews.reduce((sum, r) => sum + r.rating, 0) / studio.reviews.length).toFixed(1)
    : null;
  const reviewCount = studio.reviews?.length || studio._count?.reviews || 0;
  const imageUrl = studio.images?.[0];
  const city = studio.address?.city || '';
  const slotsCount = studio.slots?.length || 0;

  return (
    <Link to={`/studios/${studio.id}`} className="group block">
      <div className="relative rounded-2xl overflow-hidden bg-[var(--landing-card-bg)] border border-[var(--landing-border)] hover:border-[var(--landing-border-hover)] transition-all duration-300 hover:shadow-[0_8px_40px_rgba(0,0,0,0.25)]">
        <div className="relative h-52 overflow-hidden">
          {imageUrl ? (
            <img src={imageUrl} alt={studio.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
          ) : (
            <div className="w-full h-full bg-[var(--landing-surface-raised)] flex items-center justify-center">
              <MusicNote className="w-10 h-10 text-[var(--landing-text-faint)]" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

          {avgRating && (
            <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full px-2.5 py-1 shadow-md backdrop-blur-sm border border-[var(--landing-border)] bg-[var(--landing-rating-bg)]">
              <Star className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs font-bold text-[var(--landing-rating-text)]">{avgRating}</span>
            </div>
          )}

          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
            <div className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-sm font-bold text-white">
              {studio.priceHour}€{t('landing.studios_section.per_hour')}
            </div>
            {slotsCount > 0 && (
              <div className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-xs font-medium text-white/90">
                {slotsCount} {slotsCount === 1 ? t('landing.studios_section.slot') : t('landing.studios_section.slots')}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 space-y-2">
          <h4 className="font-bold text-[var(--landing-text)] text-[15px] truncate group-hover:text-[#FB350E] transition-colors">{studio.name}</h4>
          <div className="flex items-center justify-between gap-2">
            {city ? (
              <div className="flex items-center gap-1.5 text-[var(--landing-text-muted)] text-xs min-w-0">
                <LocationDot className="w-3 h-3 shrink-0" />
                <span className="truncate">{city}</span>
              </div>
            ) : (
              <div />
            )}
            {studio.host?.name && (
              <span className="text-[11px] text-[var(--landing-text-dim)] truncate shrink-0">{studio.host.name}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

// --- Navbar ---
function LandingNav({ theme, setTheme }) {
  const { t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (mobileOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const navLinks = [
    { href: '#solutions', label: t('landing.nav.solutions') },
    { href: '#platform', label: t('landing.nav.platform') },
    { href: '#how', label: t('landing.how.tag') },
    { href: '#network', label: t('landing.nav.network') },
  ];

  const logo = theme === 'dark' ? LogoWhite : LogoDark;

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'bg-[var(--landing-overlay)] backdrop-blur-2xl border-b border-[var(--landing-border)] py-3 shadow-[0_8px_32px_rgba(0,0,0,0.15)]'
          : 'bg-transparent py-6'
      }`}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <Link to="/" className="shrink-0 flex items-center group">
            <img src={logo} alt="LYBR" className="h-7 w-auto object-contain group-hover:opacity-80 transition-opacity" />
          </Link>
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => (
              <a key={item.href} href={item.href} className="px-4 py-2 text-sm text-[var(--landing-text-muted)] hover:text-[var(--landing-text)] font-medium transition-colors rounded-lg hover:bg-[var(--landing-surface-raised)]">
                {item.label}
              </a>
            ))}
          </div>
          <div className="hidden lg:flex items-center gap-3">
            <ThemeToggle theme={theme} setTheme={setTheme} />
            <LandingLanguageToggle />
            <Link to="/auth" className="px-5 py-2 text-sm text-[var(--landing-text-muted)] font-medium hover:text-[var(--landing-text)] transition-colors">
              {t('auth.login', 'Connexion')}
            </Link>
            <Link to="/discover" className="relative px-6 py-2.5 rounded-full bg-[#FB350E] text-white text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_24px_rgba(251,53,14,0.5)] active:scale-95">
              {t('landing.nav.cta')}
            </Link>
          </div>
          <div className="flex lg:hidden items-center gap-2">
            <ThemeToggle theme={theme} setTheme={setTheme} />
            <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2 text-[var(--landing-text-muted)] hover:text-[var(--landing-text)] transition-colors" aria-label="Menu">
              {mobileOpen ? <Xmark className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-[var(--landing-overlay)] backdrop-blur-2xl lg:hidden flex flex-col pt-24 px-8 pb-8">
          <div className="flex flex-col gap-2 flex-1">
            {navLinks.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="text-2xl text-[var(--landing-text-muted)] hover:text-[var(--landing-text)] font-medium py-3 border-b border-[var(--landing-border)] transition-colors">
                {item.label}
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-3 mt-8">
            <LandingLanguageToggle />
            <Link to="/auth" className="text-center py-3 text-[var(--landing-text-muted)] font-medium border border-[var(--landing-border)] rounded-xl">{t('auth.login', 'Connexion')}</Link>
            <Link to="/discover" className="text-center py-3 bg-[#FB350E] text-white font-bold rounded-xl">{t('landing.nav.cta')}</Link>
          </div>
        </div>
      )}
    </>
  );
}

// --- Main ---
export default function HomePage() {
  const { t } = useTranslation();

  // Theme
  const [theme, setTheme] = useState(() => localStorage.getItem('landing-theme') || 'dark');
  useEffect(() => { localStorage.setItem('landing-theme', theme); }, [theme]);

  // Scroll state
  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrollY(y);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? (y / docHeight) * 100 : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Hero mouse glow
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const heroRef = useRef(null);
  const handleMouseMove = useCallback((e) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    setMousePos({ x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 });
  }, []);

  // Hero text rotation
  const [heroTextIndex, setHeroTextIndex] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setHeroTextIndex(prev => (prev + 1) % HERO_ROTATION_KEYS.length), 3000);
    return () => clearInterval(interval);
  }, []);

  // Testimonials
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setActiveTestimonial(prev => (prev + 1) % TESTIMONIALS.length), 5000);
    return () => clearInterval(interval);
  }, []);

  // FAQ
  const [openFaq, setOpenFaq] = useState(null);

  // Studios
  const { data: topRated = [], isLoading: loadingTopRated } = useQuery({
    queryKey: ['landing-top-rated'],
    queryFn: async () => { const { data } = await apiClient.get('/studios/landing/top-rated'); return data; },
    staleTime: 5 * 60 * 1000,
  });
  const { data: recentlyBooked = [], isLoading: loadingRecent } = useQuery({
    queryKey: ['landing-recently-booked'],
    queryFn: async () => { const { data } = await apiClient.get('/studios/landing/recently-booked'); return data; },
    staleTime: 5 * 60 * 1000,
  });

  return (
    <div className="landing-root relative min-h-screen bg-[var(--landing-bg)] text-[var(--landing-text)] font-sans selection:bg-[#FB350E]/30 selection:text-white overflow-x-hidden transition-colors duration-500" data-theme={theme}>
      {/* Scroll progress */}
      <div className="fixed top-0 left-0 right-0 z-[60] h-[3px] bg-transparent pointer-events-none">
        <div className="h-full bg-[#FB350E] shadow-[0_0_8px_rgba(251,53,14,0.6)]" style={{ width: `${scrollProgress}%` }} />
      </div>

      <BackgroundGlows scrollY={scrollY} />
      <LandingNav theme={theme} setTheme={setTheme} />
      <NotificationToast t={t} />
      <BackToTop visible={scrollY > 600} />

      <main className="relative z-10 w-full">

        {/* ═══════════ HERO ═══════════ */}
        <section ref={heroRef} onMouseMove={handleMouseMove} className="relative pt-28 md:pt-32 pb-6 px-6 flex flex-col items-center text-center max-w-7xl mx-auto">
          <div className="absolute inset-0 pointer-events-none hidden md:block" style={{ background: `radial-gradient(600px circle at ${mousePos.x}% ${mousePos.y}%, rgba(251,53,14,0.07), transparent 60%)` }} />

          <Reveal>
            <div className="inline-flex items-center gap-2 border border-[var(--landing-border)] rounded-full px-4 py-2 text-xs sm:text-sm text-[var(--landing-text-muted)] bg-[var(--landing-surface-raised)] backdrop-blur-md mb-6">
              <Shield className="w-3.5 h-3.5 text-[#FB350E]" />
              <span className="font-medium">{t('landing.hero.tag')}</span>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="text-[2.25rem] sm:text-5xl md:text-6xl lg:text-[4.25rem] font-display font-medium mb-3 leading-[1.08] max-w-4xl mx-auto">
              <span className="text-transparent bg-clip-text bg-gradient-to-b from-[var(--landing-text)] via-[var(--landing-text)] to-[var(--landing-text-muted)]">
                {t('landing.hero.title')}
              </span>
            </h1>
            <div className="h-9 md:h-10 overflow-hidden mb-5">
              <div className="hero-rotation-track" style={{ transform: `translateY(-${heroTextIndex * (window.innerWidth >= 768 ? 40 : 36)}px)` }}>
                {HERO_ROTATION_KEYS.map((key) => (
                  <div key={key} className="h-9 md:h-10 flex items-center justify-center">
                    <span className="text-xl md:text-2xl font-display font-medium text-[#FB350E]">{t(`landing.heroRotation.${key}`)}</span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={160}>
            <p className="text-sm sm:text-base md:text-lg text-[var(--landing-text-muted)] max-w-2xl mx-auto mb-7 leading-relaxed font-sans">{t('landing.hero.subtitle')}</p>
          </Reveal>

          <Reveal delay={240} className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
            <Link to="/discover" className="px-6 py-3 rounded-full bg-[#FB350E] text-white font-bold transition-all shadow-[0_4px_32px_rgba(251,53,14,0.35)] hover:shadow-[0_4px_48px_rgba(251,53,14,0.55)] hover:brightness-110 active:scale-95 flex items-center gap-2 text-sm">
              <Search className="w-3.5 h-3.5" />{t('landing.hero.cta_discover')}
            </Link>
            <Link to="/create-studio" className="px-6 py-3 rounded-full bg-[var(--landing-surface-raised)] hover:bg-[var(--landing-surface-hover)] border border-[var(--landing-border)] text-[var(--landing-text)] font-medium transition-all flex items-center gap-2 text-sm group backdrop-blur-sm">
              {t('landing.hero.cta_host')}
              <ChevronRight className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
            </Link>
          </Reveal>

          <Reveal delay={320}>
            <div className="flex flex-wrap justify-center gap-6 md:gap-8">
              {[
                { icon: Lock, label: t('landing.trust.stripe') },
                { icon: Shield, label: t('landing.trust.gdpr') },
                { icon: Bell, label: t('landing.trust.support') },
                { icon: LocationDot, label: t('landing.trust.french') },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-2 text-[var(--landing-text-faint)] text-xs font-medium">
                  <Icon className="w-3.5 h-3.5" /><span>{label}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        {/* ═══════════ PLATFORM MOCKUP ═══════════ */}
        <section className="py-20 md:py-28 px-6">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <Reveal className="relative flex justify-center">
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-[60%] bg-gradient-to-tr from-[var(--landing-glow-purple)]/40 via-[var(--landing-glow-red)]/10 to-[var(--landing-glow-purple)]/20 blur-[100px] -z-10 rounded-full" />
              <img src={WebMockup} alt="LYBR Platform" className="w-full max-w-[520px] h-auto object-contain drop-shadow-[0_20px_60px_rgba(41,35,92,0.35)] relative z-0" />
            </Reveal>
            <Reveal delay={150}>
              <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
                <div className="inline-flex items-center gap-2 border border-[var(--landing-border)] rounded-full px-4 py-2 text-xs text-[var(--landing-text-muted)] bg-[var(--landing-surface-raised)] uppercase tracking-[0.15em] mb-6">
                  <Star className="w-3.5 h-3.5 text-[#FB350E]" /><span>{t('landing.mockup.tag')}</span>
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-medium mb-6 leading-[1.1]">{t('landing.mockup.title')}</h2>
                <p className="text-base md:text-lg text-[var(--landing-text-muted)] leading-relaxed font-sans mb-8 max-w-lg">{t('landing.mockup.description')}</p>
                <Link to="/discover" className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#FB350E] text-white font-bold transition-all text-sm active:scale-95 hover:brightness-110 hover:shadow-[0_0_30px_rgba(251,53,14,0.3)]">
                  {t('landing.mockup.cta')} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ═══════════ SOCIAL PROOF MARQUEE ═══════════ */}
        <section id="network" className="py-20 border-y border-[var(--landing-border)]">
          <div className="max-w-7xl mx-auto px-6">
            <Reveal className="flex flex-col items-center">
              <span className="text-xs font-semibold text-[var(--landing-text-dim)] mb-3 uppercase tracking-[0.2em]">{t('landing.proof.title')}</span>
              <p className="text-[var(--landing-text-muted)] text-sm mb-12 text-center">
                {t('landing.proof.subtitle')}<br className="hidden sm:block" />{t('landing.proof.subtitle2')}
              </p>
            </Reveal>
          </div>
          <div className="overflow-hidden">
            <div className="marquee-track flex">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(({ icon: Icon, key }, i) => (
                <div key={i} className="flex items-center gap-3 mx-12 shrink-0">
                  <Icon className="w-5 h-5 text-[var(--landing-text-faint)]" />
                  <span className="text-lg font-display font-medium text-[var(--landing-text-muted)] whitespace-nowrap">{t(`landing.proof.${key}`)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════ CITY MARQUEE ═══════════ */}
        <section className="py-6 overflow-hidden border-b border-[var(--landing-border)]">
          <div className="city-marquee-track flex">
            {[...CITIES, ...CITIES, ...CITIES, ...CITIES].map((city, i) => (
              <div key={i} className="flex items-center gap-2.5 mx-8 shrink-0">
                <LocationDot className="w-3 h-3 text-[#FB350E]/50" />
                <span className="text-sm font-medium text-[var(--landing-text-faint)] uppercase tracking-[0.15em] whitespace-nowrap">{city}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ═══════════ STATS ═══════════ */}
        <section className="py-20 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-4">
              {[
                { value: 50, suffix: '+', label: t('landing.stats.studios') },
                { value: 200, suffix: '+', label: t('landing.stats.bookings') },
                { value: 98, suffix: '%', label: t('landing.stats.satisfaction') },
                { value: 12, suffix: '+', label: t('landing.stats.cities') },
              ].map((stat, i) => (
                <Reveal key={stat.label} delay={i * 100}>
                  <div className="text-center">
                    <div className="text-4xl md:text-5xl font-display font-medium mb-2"><AnimatedCounter end={stat.value} suffix={stat.suffix} /></div>
                    <div className="text-sm text-[var(--landing-text-dim)] font-medium uppercase tracking-wider">{stat.label}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════ TOP RATED STUDIOS ═══════════ */}
        {(loadingTopRated || topRated.length > 0) && (
          <section className="py-24 px-6">
            <div className="max-w-7xl mx-auto">
              <Reveal className="text-center mb-14">
                <span className="border border-[var(--landing-border)] rounded-full px-4 py-1.5 text-xs text-[var(--landing-text-muted)] uppercase tracking-[0.15em] mb-6 inline-block bg-[var(--landing-surface-raised)]">{t('landing.studios_section.top_rated_tag')}</span>
                <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.studios_section.top_rated_title')}</h2>
                <p className="text-lg text-[var(--landing-text-muted)] max-w-xl mx-auto font-sans">{t('landing.studios_section.top_rated_subtitle')}</p>
              </Reveal>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {loadingTopRated
                  ? Array.from({ length: 4 }).map((_, i) => <LandingStudioSkeleton key={i} />)
                  : topRated.slice(0, 4).map((studio, i) => (
                    <Reveal key={studio.id} delay={i * 80}><LandingStudioCard studio={studio} t={t} /></Reveal>
                  ))
                }
              </div>
              {!loadingTopRated && (
                <Reveal delay={400} className="flex justify-center mt-10">
                  <Link to="/discover" className="inline-flex items-center gap-2 text-[var(--landing-text-muted)] hover:text-[var(--landing-text)] font-medium text-sm transition-colors">
                    {t('landing.studios_section.view_all')} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </Reveal>
              )}
            </div>
          </section>
        )}

        {/* ═══════════ STUDIO SHOWCASE ═══════════ */}
        <section id="solutions" className="py-24 px-6">
          <Reveal className="max-w-7xl mx-auto relative rounded-3xl overflow-hidden min-h-[480px] flex border border-[var(--landing-border)] group">
            <div className="absolute inset-0 z-0">
              <img src={StudioImage} alt="Recording Studio" className="w-full h-full object-cover transition-transform duration-[20s] ease-out group-hover:scale-110 opacity-40 mix-blend-luminosity" />
              <div className="absolute inset-0 showcase-gradient-h" />
              <div className="absolute inset-0 showcase-gradient-v" />
            </div>
            <div className="relative z-10 w-full md:w-[60%] p-10 md:p-16 lg:p-20 flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 border border-[var(--landing-border-hover)] rounded-full px-4 py-2 text-sm text-[var(--landing-text)] bg-[var(--landing-surface-raised)] backdrop-blur-md mb-8 w-fit">
                <Star className="w-3.5 h-3.5 text-[#FB350E]" /><span className="font-medium">{t('landing.showcase.tag')}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-medium mb-6 leading-[1.1]">{t('landing.showcase.title')}</h2>
              <p className="text-base md:text-lg text-[var(--landing-text-muted)] mb-10 max-w-lg leading-relaxed font-sans">{t('landing.showcase.description')}</p>
              <Link to="/discover" className="inline-flex items-center gap-3 w-fit px-7 py-3.5 rounded-full bg-[#FB350E] text-white font-bold transition-all text-base hover:brightness-110 hover:shadow-[0_0_40px_rgba(251,53,14,0.3)] active:scale-95">
                {t('landing.showcase.cta')} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>
        </section>

        {/* ═══════════ COMPARISON ═══════════ */}
        <section className="py-28 px-6">
          <div className="max-w-4xl mx-auto">
            <Reveal className="text-center mb-16">
              <span className="border border-[var(--landing-border)] rounded-full px-4 py-1.5 text-xs text-[var(--landing-text-muted)] uppercase tracking-[0.15em] mb-6 inline-block bg-[var(--landing-surface-raised)]">{t('landing.comparison.tag')}</span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.comparison.title')}</h2>
              <p className="text-lg text-[var(--landing-text-muted)] max-w-xl mx-auto font-sans">{t('landing.comparison.subtitle')}</p>
            </Reveal>
            <Reveal>
              <div className="grid grid-cols-2 gap-3 md:gap-4">
                <div className="px-5 py-3 rounded-xl bg-[var(--landing-surface-raised)] border border-[var(--landing-border)] text-center">
                  <span className="text-sm font-bold text-[var(--landing-text-muted)]">{t('landing.comparison.before')}</span>
                </div>
                <div className="px-5 py-3 rounded-xl bg-[#FB350E]/10 border border-[#FB350E]/20 text-center">
                  <span className="text-sm font-bold text-[#FB350E]">{t('landing.comparison.after')}</span>
                </div>
                {Array.from({ length: COMPARISON_COUNT }).map((_, i) => (
                  <Reveal key={i} delay={i * 60} className="contents">
                    <div className="px-5 py-4 rounded-xl bg-[var(--landing-surface)] border border-[var(--landing-border)] flex items-start gap-3">
                      <CircleXmark className="w-4 h-4 text-red-400/50 shrink-0 mt-0.5" />
                      <span className="text-sm text-[var(--landing-text-muted)] leading-relaxed">{t(`landing.comparison.before${i + 1}`)}</span>
                    </div>
                    <div className="px-5 py-4 rounded-xl bg-[var(--landing-surface-raised)] border border-[var(--landing-border)] flex items-start gap-3">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-sm text-[var(--landing-text)] leading-relaxed">{t(`landing.comparison.after${i + 1}`)}</span>
                    </div>
                  </Reveal>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ═══════════ FOR HOSTS ═══════════ */}
        <section id="hosts" className="py-28 px-6">
          <div className="max-w-7xl mx-auto">
            <Reveal className="text-center mb-20">
              <span className="border border-[var(--landing-border)] rounded-full px-4 py-1.5 text-xs text-[var(--landing-text-muted)] uppercase tracking-[0.15em] mb-6 inline-block bg-[var(--landing-surface-raised)]">{t('landing.hosts.tag')}</span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.hosts.title')}</h2>
              <p className="text-lg md:text-xl text-[var(--landing-text-muted)] max-w-2xl mx-auto font-sans">{t('landing.hosts.subtitle')}</p>
            </Reveal>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: Euro, title: t('landing.hosts.earnings_title'), desc: t('landing.hosts.earnings_desc'), stat: '85%', statLabel: t('landing.hosts.earnings_stat'), color: '#FB350E' },
                { icon: Calendar, title: t('landing.hosts.slots_title'), desc: t('landing.hosts.slots_desc'), stat: '24/7', statLabel: t('landing.hosts.slots_stat'), color: '#29235C' },
                { icon: TrendUp, title: t('landing.hosts.payouts_title'), desc: t('landing.hosts.payouts_desc'), stat: 'T+2', statLabel: t('landing.hosts.payouts_stat'), color: '#10B981' },
              ].map((benefit, i) => (
                <Reveal key={i} delay={i * 120}>
                  <div className="relative group h-full">
                    <div className="absolute inset-0 bg-gradient-to-b from-[var(--landing-surface-raised)] to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="relative border border-[var(--landing-border)] rounded-3xl p-8 h-full bg-[var(--landing-surface)] hover:border-[var(--landing-border-hover)] transition-colors duration-500">
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6" style={{ background: `${benefit.color}15`, border: `1px solid ${benefit.color}25` }}>
                        <benefit.icon className="w-6 h-6" style={{ color: benefit.color }} />
                      </div>
                      <h3 className="text-xl font-display font-medium mb-3">{benefit.title}</h3>
                      <p className="text-sm text-[var(--landing-text-muted)] leading-relaxed font-sans mb-6">{benefit.desc}</p>
                      <div className="pt-5 border-t border-[var(--landing-border)]">
                        <span className="text-3xl font-display font-medium">{benefit.stat}</span>
                        <span className="text-xs text-[var(--landing-text-dim)] ml-2.5">{benefit.statLabel}</span>
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal delay={400} className="flex justify-center mt-12">
              <Link to="/create-studio" className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[var(--landing-surface-raised)] hover:bg-[var(--landing-surface-hover)] border border-[var(--landing-border)] text-[var(--landing-text)] font-bold transition-all active:scale-95 group">
                {t('landing.hosts.cta')}
                <ArrowRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ═══════════ FEATURES ═══════════ */}
        <section id="platform" className="py-20 px-6">
          <div className="max-w-7xl mx-auto">
            <Reveal className="text-center mb-24">
              <span className="border border-[var(--landing-border)] rounded-full px-4 py-1.5 text-xs text-[var(--landing-text-muted)] uppercase tracking-[0.15em] mb-6 inline-block bg-[var(--landing-surface-raised)]">{t('landing.features.tag')}</span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.features.title')}</h2>
              <p className="text-lg md:text-xl text-[var(--landing-text-muted)] max-w-2xl mx-auto font-sans">{t('landing.features.subtitle')}</p>
            </Reveal>

            {/* Mobile App */}
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center mb-40">
              <Reveal>
                <div className="space-y-6 max-w-xl">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#FB350E]/10 border border-[#FB350E]/20 text-[#FB350E]"><Search className="w-6 h-6" /></div>
                  <h3 className="text-3xl md:text-[2.75rem] font-display font-medium leading-[1.12]">{t('landing.mobile.title')}</h3>
                  <p className="text-base md:text-lg text-[var(--landing-text-muted)] leading-relaxed font-sans">{t('landing.mobile.description')}</p>
                  <div className="space-y-4 bg-[var(--landing-surface)] border border-[var(--landing-border)] p-6 rounded-2xl mt-4">
                    {[
                      { title: t('landing.mobile.search'), desc: t('landing.mobile.search_desc') },
                      { title: t('landing.mobile.ratings'), desc: t('landing.mobile.ratings_desc') },
                      { title: t('landing.mobile.favorites'), desc: t('landing.mobile.favorites_desc') },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-4">
                        <div className="mt-0.5 bg-[#29235C]/40 p-2 rounded-lg text-white shrink-0"><Check className="w-4 h-4" /></div>
                        <div>
                          <h4 className="font-bold text-[var(--landing-text)] mb-0.5 text-sm">{item.title}</h4>
                          <p className="text-[var(--landing-text-muted)] text-sm">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
              <Reveal delay={150} className="relative flex justify-center lg:justify-end">
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-gradient-to-tr from-[var(--landing-glow-purple)] to-[var(--landing-glow-red)]/60 blur-[120px] opacity-30 rounded-full" />
                <div className="relative">
                  <div className="absolute -left-16 top-[18%] p-3.5 rounded-xl bg-[var(--landing-card-bg)] backdrop-blur-xl border border-[var(--landing-border)] shadow-[0_8px_32px_rgba(0,0,0,0.2)] hidden md:flex items-center gap-2.5 floating-card-1">
                    <Star className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-bold text-[var(--landing-text)]">{t('landing.mobile.top_rated')}</span>
                    <span className="text-xs text-[var(--landing-text-muted)]">4.9</span>
                  </div>
                  <div className="absolute -right-10 bottom-[30%] p-3.5 rounded-xl bg-[var(--landing-card-bg)] backdrop-blur-xl border border-[#FB350E]/20 shadow-[0_8px_32px_rgba(251,53,14,0.1)] hidden md:flex items-center gap-3 z-10 floating-card-2">
                    <Heart className="w-4 h-4 text-[#FB350E]" />
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-[var(--landing-text)]">{t('landing.mobile.saved')}</span>
                      <span className="text-xs text-[var(--landing-text-muted)]">{t('landing.mobile.saved_desc')}</span>
                    </div>
                  </div>
                  <img src={MobileMockup} alt="LYBR Mobile" className="w-[300px] md:w-[360px] object-contain drop-shadow-[0_40px_80px_rgba(0,0,0,0.5)]" />
                </div>
              </Reveal>
            </div>

            {/* Slot Splitting */}
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center mb-40">
              <Reveal delay={150} className="order-2 lg:order-1 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-[var(--landing-glow-purple)]/20 to-[var(--landing-glow-red)]/10 blur-[100px] opacity-30 rounded-full" />
                <div className="relative bg-[var(--landing-surface-raised)] p-[1px] rounded-3xl">
                  <div className="bg-[var(--landing-card-bg)] backdrop-blur-xl rounded-3xl p-8 md:p-10 overflow-hidden">
                    <div className="border border-[var(--landing-border)] rounded-2xl bg-[var(--landing-surface)] p-7">
                      <div className="flex justify-between items-center mb-7">
                        <div className="flex items-center gap-3">
                          <div className="w-2.5 h-2.5 rounded-full bg-[#FB350E] animate-pulse" />
                          <span className="text-[var(--landing-text)] font-medium">{t('landing.slots.timeline')}</span>
                        </div>
                        <span className="text-[10px] font-bold px-2.5 py-1 bg-[#29235C]/40 text-white rounded-md tracking-[0.15em]">{t('landing.slots.live')}</span>
                      </div>
                      <div className="h-16 w-full bg-[var(--landing-bg)] rounded-xl flex relative border border-[var(--landing-border)] mb-5 overflow-hidden">
                        <div className="w-[30%] flex items-center justify-center text-xs font-medium text-[var(--landing-text-faint)] shrink-0">10:00 - 13:00</div>
                        <div className="w-[40%] bg-gradient-to-r from-[#29235C]/80 to-[#29235C]/60 flex items-center justify-center text-xs font-bold text-white border-x-2 border-[#FB350E]/60 shadow-[inset_0_0_20px_rgba(251,53,14,0.15)] shrink-0">{t('landing.slots.reserved')}</div>
                        <div className="w-[30%] flex items-center justify-center text-xs font-medium text-[var(--landing-text-faint)] shrink-0">17:00 - 20:00</div>
                      </div>
                      <div className="flex justify-between text-xs text-[var(--landing-text-dim)] px-1">
                        <span>{t('landing.slots.precision')}</span><span>{t('landing.slots.no_conflict')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
              <Reveal className="order-1 lg:order-2">
                <div className="space-y-6 max-w-xl">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#29235C]/30 border border-[#29235C]/40 text-indigo-300"><CalendarPlus className="w-6 h-6" /></div>
                  <h3 className="text-3xl md:text-[2.75rem] font-display font-medium leading-[1.12]">{t('landing.slots.title')}</h3>
                  <p className="text-base md:text-lg text-[var(--landing-text-muted)] leading-relaxed font-sans">{t('landing.slots.description')}</p>
                </div>
              </Reveal>
            </div>

            {/* Payments */}
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
              <Reveal>
                <div className="space-y-6 max-w-xl">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/15 text-emerald-400"><CreditCard className="w-6 h-6" /></div>
                  <h3 className="text-3xl md:text-[2.75rem] font-display font-medium leading-[1.12]">{t('landing.payments.title')}</h3>
                  <p className="text-base md:text-lg text-[var(--landing-text-muted)] leading-relaxed font-sans mb-4">{t('landing.payments.description')}</p>
                  <Link to="/discover" className="inline-flex items-center gap-2 text-[var(--landing-text)] font-semibold transition-colors hover:text-[#FB350E] text-sm">
                    {t('landing.payments.cta')} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Reveal>
              <Reveal delay={150} className="relative">
                <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/10 to-[var(--landing-glow-purple)]/20 blur-[100px] opacity-30 rounded-full" />
                <div className="relative bg-[var(--landing-surface-raised)] p-[1px] rounded-3xl">
                  <div className="bg-[var(--landing-card-bg)] backdrop-blur-xl rounded-3xl p-8 md:p-10 overflow-hidden">
                    <div className="border border-[var(--landing-border)] rounded-2xl bg-gradient-to-br from-[var(--landing-surface-raised)] to-transparent p-7">
                      <div className="flex items-center justify-between mb-8 pb-5 border-b border-[var(--landing-border)]">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-xl bg-[var(--landing-bg)] border border-[var(--landing-border)] flex items-center justify-center"><CreditCard className="w-5 h-5" /></div>
                          <div>
                            <div className="text-base font-bold">{t('landing.payments.stripe')}</div>
                            <div className="text-xs text-[var(--landing-text-muted)]">{t('landing.payments.flow')}</div>
                          </div>
                        </div>
                        <div className="text-emerald-400 text-xs font-bold px-2.5 py-1 bg-emerald-400/10 rounded-lg border border-emerald-400/15">{t('landing.payments.secured')}</div>
                      </div>
                      <div className="space-y-5">
                        <div className="flex justify-between items-end">
                          <span className="text-[var(--landing-text-muted)] text-sm">{t('landing.payments.host_share')}</span>
                          <span className="text-2xl md:text-3xl font-display font-medium tracking-tight"><Euro className="w-5 h-5 inline-block mr-1 opacity-60" />240.50</span>
                        </div>
                        <div className="w-full bg-[var(--landing-bg)] h-3 rounded-full overflow-hidden border border-[var(--landing-border)] relative">
                          <div className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-full w-[85%] rounded-full relative overflow-hidden shadow-[0_0_12px_rgba(16,185,129,0.4)]">
                            <div className="absolute inset-0 shimmer-bar" />
                          </div>
                        </div>
                        <div className="flex justify-between text-xs text-[var(--landing-text-dim)] pt-1 font-medium">
                          <span>{t('landing.payments.platform_fee')}</span><span>{t('landing.payments.auto_transfer')}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ═══════════ RECENTLY BOOKED ═══════════ */}
        {(loadingRecent || recentlyBooked.length > 0) && (
          <section className="py-24 px-6">
            <div className="max-w-7xl mx-auto">
              <Reveal className="text-center mb-14">
                <span className="border border-[var(--landing-border)] rounded-full px-4 py-1.5 text-xs text-[var(--landing-text-muted)] uppercase tracking-[0.15em] mb-6 inline-block bg-[var(--landing-surface-raised)]">{t('landing.studios_section.recent_tag')}</span>
                <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.studios_section.recent_title')}</h2>
                <p className="text-lg text-[var(--landing-text-muted)] max-w-xl mx-auto font-sans">{t('landing.studios_section.recent_subtitle')}</p>
              </Reveal>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {loadingRecent
                  ? Array.from({ length: 4 }).map((_, i) => <LandingStudioSkeleton key={i} />)
                  : recentlyBooked.slice(0, 4).map((studio, i) => (
                    <Reveal key={studio.id} delay={i * 80}><LandingStudioCard studio={studio} t={t} /></Reveal>
                  ))
                }
              </div>
              {!loadingRecent && (
                <Reveal delay={400} className="flex justify-center mt-10">
                  <Link to="/discover" className="inline-flex items-center gap-2 text-[var(--landing-text-muted)] hover:text-[var(--landing-text)] font-medium text-sm transition-colors">
                    {t('landing.studios_section.view_all')} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </Reveal>
              )}
            </div>
          </section>
        )}

        {/* ═══════════ TESTIMONIALS ═══════════ */}
        <section className="py-28 px-6">
          <div className="max-w-4xl mx-auto">
            <Reveal className="text-center mb-16">
              <span className="border border-[var(--landing-border)] rounded-full px-4 py-1.5 text-xs text-[var(--landing-text-muted)] uppercase tracking-[0.15em] mb-6 inline-block bg-[var(--landing-surface-raised)]">{t('landing.testimonials.tag')}</span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.testimonials.title')}</h2>
            </Reveal>
            <div className="relative overflow-hidden rounded-3xl">
              <div className="flex transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ transform: `translateX(-${activeTestimonial * 100}%)` }}>
                {TESTIMONIALS.map((testimonial, i) => (
                  <div key={i} className="w-full shrink-0 px-2">
                    <div className="bg-[var(--landing-surface-raised)] p-[1px] rounded-3xl">
                      <div className="bg-[var(--landing-card-bg)] backdrop-blur-xl rounded-3xl p-10 md:p-14 text-center">
                        <div className="w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center text-xl font-bold text-white" style={{ background: `linear-gradient(135deg, ${testimonial.color}30, ${testimonial.color}60)`, border: `2px solid ${testimonial.color}50` }}>
                          {testimonial.initials}
                        </div>
                        <div className="flex justify-center gap-1 mb-6">
                          {Array.from({ length: 5 }).map((_, s) => (
                            <Star key={s} className={`w-4 h-4 ${s < testimonial.rating ? 'text-amber-400' : 'text-[var(--landing-text-faint)]'}`} />
                          ))}
                        </div>
                        <p className="text-lg md:text-xl text-[var(--landing-text-muted)] leading-relaxed font-sans mb-8 max-w-2xl mx-auto">
                          "{t(`landing.testimonials.quote${i}`)}"
                        </p>
                        <div className="text-[var(--landing-text)] font-bold">{testimonial.name}</div>
                        <div className="text-[var(--landing-text-muted)] text-sm">{testimonial.role} — {testimonial.city}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-center gap-2 mt-8">
              {TESTIMONIALS.map((_, i) => (
                <button key={i} onClick={() => setActiveTestimonial(i)} className={`h-2 rounded-full transition-all duration-300 ${i === activeTestimonial ? 'bg-[#FB350E] w-8' : 'bg-[var(--landing-text-faint)] w-2 hover:bg-[var(--landing-text-dim)]'}`} aria-label={`Testimonial ${i + 1}`} />
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════ HOW IT WORKS ═══════════ */}
        <section id="how" className="py-28 px-6">
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-20">
              <span className="border border-[var(--landing-border)] rounded-full px-4 py-1.5 text-xs text-[var(--landing-text-muted)] uppercase tracking-[0.15em] mb-6 inline-block bg-[var(--landing-surface-raised)]">{t('landing.how.tag')}</span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.how.title')}</h2>
              <p className="text-lg text-[var(--landing-text-muted)] max-w-xl mx-auto font-sans">{t('landing.how.subtitle')}</p>
            </Reveal>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: Search, num: '01', title: t('landing.how.step1_title'), desc: t('landing.how.step1_desc'), color: '#FB350E' },
                { icon: CreditCard, num: '02', title: t('landing.how.step2_title'), desc: t('landing.how.step2_desc'), color: '#29235C' },
                { icon: MusicNote, num: '03', title: t('landing.how.step3_title'), desc: t('landing.how.step3_desc'), color: '#FB350E' },
              ].map((step, i) => (
                <Reveal key={step.num} delay={i * 120}>
                  <div className="relative group h-full">
                    <div className="absolute inset-0 bg-gradient-to-b from-[var(--landing-surface-raised)] to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="relative border border-[var(--landing-border)] rounded-3xl p-8 h-full bg-[var(--landing-surface)] hover:border-[var(--landing-border-hover)] transition-colors duration-500">
                      <span className="text-5xl font-display font-medium text-[var(--landing-text-faint)] absolute top-6 right-8">{step.num}</span>
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-6" style={{ background: `${step.color}15`, border: `1px solid ${step.color}25` }}>
                        <step.icon className="w-5 h-5" style={{ color: step.color }} />
                      </div>
                      <h3 className="text-xl font-display font-medium mb-3">{step.title}</h3>
                      <p className="text-sm text-[var(--landing-text-muted)] leading-relaxed font-sans">{step.desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════ FAQ ═══════════ */}
        <section className="py-28 px-6">
          <div className="max-w-3xl mx-auto">
            <Reveal className="text-center mb-16">
              <span className="border border-[var(--landing-border)] rounded-full px-4 py-1.5 text-xs text-[var(--landing-text-muted)] uppercase tracking-[0.15em] mb-6 inline-block bg-[var(--landing-surface-raised)]">{t('landing.faq.tag')}</span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.faq.title')}</h2>
            </Reveal>
            <div className="space-y-3">
              {Array.from({ length: FAQ_COUNT }).map((_, i) => (
                <Reveal key={i} delay={i * 60}>
                  <div className="border border-[var(--landing-border)] rounded-2xl bg-[var(--landing-surface)] overflow-hidden hover:border-[var(--landing-border-hover)] transition-colors">
                    <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between p-6 text-left group">
                      <span className="font-medium text-[var(--landing-text)] pr-4">{t(`landing.faq.q${i + 1}`)}</span>
                      {openFaq === i
                        ? <ChevronUp className="w-4 h-4 text-[#FB350E] shrink-0" />
                        : <ChevronDown className="w-4 h-4 text-[var(--landing-text-dim)] group-hover:text-[var(--landing-text-muted)] shrink-0 transition-colors" />
                      }
                    </button>
                    <div className={`overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${openFaq === i ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'}`}>
                      <p className="px-6 pb-6 text-sm text-[var(--landing-text-muted)] leading-relaxed font-sans">{t(`landing.faq.a${i + 1}`)}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════ BOTTOM CTA ═══════════ */}
        <section className="py-28 px-6 relative overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[50vh] bg-[var(--landing-glow-purple)] rounded-full blur-[200px] opacity-20" />
            <div className="absolute top-1/3 right-1/4 w-[30vw] h-[30vh] bg-[var(--landing-glow-red)] rounded-full blur-[150px] opacity-10" />
          </div>
          <Reveal className="relative max-w-5xl mx-auto text-center">
            <div className="relative p-[1px] rounded-[2.5rem] overflow-hidden">
              <div className="absolute inset-[-2px] conic-border-spin rounded-[2.5rem]" />
              <div className="relative bg-[var(--landing-card-bg)] backdrop-blur-2xl rounded-[2.5rem] px-8 py-16 md:px-16 md:py-24 lg:px-24 lg:py-28">
                <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-medium mb-8 leading-[1.1]">{t('landing.cta.title')}</h2>
                <p className="text-base md:text-lg text-[var(--landing-text-muted)] mb-12 max-w-2xl mx-auto font-sans leading-relaxed">{t('landing.cta.subtitle')}</p>
                <Link to="/discover" className="inline-flex items-center gap-2.5 px-10 py-4 rounded-full bg-[#FB350E] text-white font-bold text-lg transition-all hover:brightness-110 hover:shadow-[0_0_40px_rgba(251,53,14,0.5)] active:scale-95">
                  <Search className="w-4 h-4" />{t('landing.cta.button')}
                </Link>
              </div>
            </div>
          </Reveal>
        </section>

        {/* ═══════════ FOOTER ═══════════ */}
        <footer className="border-t border-[var(--landing-border)] py-16 px-6 bg-[var(--landing-bg)] relative z-20">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">
              <div className="col-span-2 md:col-span-1">
                <Link to="/" className="shrink-0 inline-flex items-center mb-5">
                  <img src={theme === 'dark' ? LogoWhite : LogoDark} alt="LYBR" className="h-7 opacity-60 hover:opacity-100 transition-opacity" />
                </Link>
                <p className="text-sm text-[var(--landing-text-dim)] leading-relaxed max-w-[200px]">{t('landing.hero.subtitle').split('.')[0]}.</p>
              </div>
              <div>
                <h4 className="text-sm font-bold text-[var(--landing-text-muted)] mb-4 uppercase tracking-wider">{t('landing.footer.platform')}</h4>
                <div className="flex flex-col gap-2.5">
                  <Link to="/discover" className="text-sm text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors">{t('landing.footer.discover_studios')}</Link>
                  <Link to="/create-studio" className="text-sm text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors">{t('landing.footer.become_host')}</Link>
                  <a href="#how" className="text-sm text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors">{t('landing.footer.how_it_works')}</a>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-bold text-[var(--landing-text-muted)] mb-4 uppercase tracking-wider">{t('landing.footer.company')}</h4>
                <div className="flex flex-col gap-2.5">
                  <a href="#" className="text-sm text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors">{t('landing.footer.about')}</a>
                  <a href="#" className="text-sm text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors">{t('landing.footer.legal')}</a>
                  <a href="#" className="text-sm text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors">{t('landing.footer.terms')}</a>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-bold text-[var(--landing-text-muted)] mb-4 uppercase tracking-wider">{t('landing.footer.support')}</h4>
                <div className="flex flex-col gap-2.5">
                  <a href="#" className="text-sm text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors">{t('landing.footer.help')}</a>
                  <a href="#" className="text-sm text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors">{t('landing.footer.contact')}</a>
                  <a href="#" className="text-sm text-[var(--landing-text-dim)] hover:text-[var(--landing-text-muted)] transition-colors">{t('landing.footer.guide')}</a>
                </div>
              </div>
            </div>
            <div className="pt-8 border-t border-[var(--landing-border)] flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="text-[var(--landing-text-faint)] text-sm">&copy; {new Date().getFullYear()} LYBR. {t('landing.footer.rights')}</div>
              <LandingLanguageToggle />
            </div>
          </div>
        </footer>
      </main>

      {/* Global animations + CSS variables */}
      <style dangerouslySetInnerHTML={{ __html: `
        /* ═══ Theme Variables ═══ */
        .landing-root {
          --landing-bg: #08080A;
          --landing-bg-alt: #0A0A0E;
          --landing-text: #ffffff;
          --landing-text-muted: rgba(255,255,255,0.45);
          --landing-text-dim: rgba(255,255,255,0.30);
          --landing-text-faint: rgba(255,255,255,0.15);
          --landing-border: rgba(255,255,255,0.06);
          --landing-border-hover: rgba(255,255,255,0.12);
          --landing-surface: rgba(255,255,255,0.01);
          --landing-surface-raised: rgba(255,255,255,0.04);
          --landing-surface-hover: rgba(255,255,255,0.08);
          --landing-card-bg: rgba(10,10,14,0.80);
          --landing-overlay: rgba(8,8,10,0.92);
          --landing-glow-purple: #29235C;
          --landing-glow-red: #FB350E;
          --landing-grain-opacity: 0.035;
          --landing-dot-color: rgba(255,255,255,0.03);
          --landing-shimmer: rgba(255,255,255,0.04);
          --landing-rating-bg: rgba(20,20,28,0.75);
          --landing-rating-text: #ffffff;
        }
        .landing-root[data-theme="light"] {
          --landing-bg: #F5F5F7;
          --landing-bg-alt: #FFFFFF;
          --landing-text: #1a1a2e;
          --landing-text-muted: rgba(26,26,46,0.65);
          --landing-text-dim: rgba(26,26,46,0.50);
          --landing-text-faint: rgba(26,26,46,0.25);
          --landing-border: rgba(26,26,46,0.10);
          --landing-border-hover: rgba(26,26,46,0.20);
          --landing-surface: rgba(26,26,46,0.03);
          --landing-surface-raised: rgba(26,26,46,0.06);
          --landing-surface-hover: rgba(26,26,46,0.10);
          --landing-card-bg: rgba(255,255,255,0.90);
          --landing-overlay: rgba(245,245,247,0.96);
          --landing-glow-purple: #D4D0F0;
          --landing-glow-red: #FDD8D0;
          --landing-grain-opacity: 0.012;
          --landing-dot-color: rgba(26,26,46,0.04);
          --landing-shimmer: rgba(26,26,46,0.06);
          --landing-rating-bg: rgba(255,255,255,0.95);
          --landing-rating-text: #1a1a2e;
        }

        /* ═══ Animations ═══ */
        .reveal-element {
          opacity: 0;
          transform: translateY(28px);
          transition: opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1), transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .reveal-element.revealed { opacity: 1; transform: translateY(0); }
        .floating-card-1 { animation: float1 6s ease-in-out infinite; }
        .floating-card-2 { animation: float2 7s ease-in-out infinite; }
        @keyframes float1 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
        @keyframes float2 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        .shimmer-bar {
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
          animation: shimmer 2.5s infinite; transform: translateX(-100%);
        }
        @keyframes shimmer { 100% { transform: translateX(100%); } }
        .marquee-track { animation: marquee-scroll 25s linear infinite; }
        @keyframes marquee-scroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        .city-marquee-track { animation: city-scroll 35s linear infinite; }
        @keyframes city-scroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        @property --angle { syntax: '<angle>'; initial-value: 0deg; inherits: false; }
        .conic-border-spin {
          background: conic-gradient(from var(--angle), #FB350E, #29235C, #FB350E, transparent, #29235C, #FB350E);
          animation: conic-spin 4s linear infinite;
        }
        @keyframes conic-spin { to { --angle: 360deg; } }
        .hero-rotation-track { transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
        .grain-overlay {
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          background-repeat: repeat; background-size: 128px 128px;
        }
        .landing-skeleton-shimmer::after {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(90deg, transparent, var(--landing-shimmer), transparent);
          animation: landing-shimmer 1.8s infinite; transform: translateX(-100%);
        }
        @keyframes landing-shimmer { 100% { transform: translateX(100%); } }
        .showcase-gradient-h {
          background: linear-gradient(to right, var(--landing-bg) 0%, var(--landing-bg) 20%, transparent 100%);
        }
        .showcase-gradient-v {
          background: linear-gradient(to top, var(--landing-bg) 0%, transparent 50%);
          opacity: 0.6;
        }
        html { scroll-behavior: smooth; }
      `}} />
    </div>
  );
}
