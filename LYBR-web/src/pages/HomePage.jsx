import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LogoWhite from '../assets/Logotypes blanc@4x.png';
import WebMockup from '../assets/mockuper-Photoroom.png';
import MobileMockup from '../assets/iMockup - iPhone 15 Pro Max.png';
import StudioImage from '../assets/DSCF9183-Avec-accentuation-Bruit-1536x1024.jpg';

import {
  MusicNote, Microphone, CalendarPlus,
  CreditCard, Shield, Star,
  Headphones, ChevronRight, Check,
  ArrowRight, Search, LocationDot, Heart,
  Filter, Clock, Euro, Menu, Xmark, ChevronDown,
  ChevronUp, TrendUp, Calendar
} from '../components/icons';

// --- Constants ---
const CITIES = ['Paris', 'Lyon', 'Marseille', 'Toulouse', 'Bordeaux', 'Nice', 'Nantes', 'Strasbourg', 'Lille', 'Montpellier'];

const TESTIMONIALS = [
  { initials: 'YB', name: 'Yasmine B.', role: 'testimonial_role_0', city: 'Lyon', rating: 5, color: '#FB350E' },
  { initials: 'TL', name: 'Thomas L.', role: 'testimonial_role_1', city: 'Paris', rating: 5, color: '#29235C' },
  { initials: 'SM', name: 'Sophie M.', role: 'testimonial_role_2', city: 'Marseille', rating: 5, color: '#10B981' },
  { initials: 'KD', name: 'Karim D.', role: 'testimonial_role_3', city: 'Bordeaux', rating: 4, color: '#FB350E' },
];

const MARQUEE_ITEMS = [
  { icon: Headphones, key: 'beatmakers' },
  { icon: Microphone, key: 'labels' },
  { icon: MusicNote, key: 'artists' },
  { icon: Star, key: 'engineers' },
];

const FAQ_COUNT = 5;

// --- Scroll Reveal Hook ---
function useScrollReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return ref;
}

function Reveal({ children, delay = 0, className = "" }) {
  const ref = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`reveal-element ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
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

// --- Background ---
function BackgroundGlows() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-[#08080A]">
      <div className="absolute top-[-15%] left-[10%] w-[50vw] h-[50vh] bg-[#29235C] rounded-full blur-[180px] opacity-[0.4]" />
      <div className="absolute top-[-5%] right-[5%] w-[40vw] h-[45vh] bg-[#FB350E] rounded-full blur-[200px] opacity-[0.12]" />
      <div className="absolute top-[35%] left-[40%] w-[35vw] h-[35vw] bg-[#29235C] rounded-full blur-[220px] opacity-[0.2]" />
      <div className="absolute top-[65%] right-[15%] w-[30vw] h-[30vw] bg-[#FB350E] rounded-full blur-[180px] opacity-[0.1]" />
      <div className="absolute -bottom-[10%] left-[20%] w-[60vw] h-[50vw] bg-[#29235C] rounded-full blur-[200px] opacity-[0.25]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.03)_1px,transparent_0)] bg-[size:48px_48px]" />
    </div>
  );
}

// --- Language Toggle for Landing ---
function LandingLanguageToggle() {
  const { i18n } = useTranslation();
  const isFr = i18n.language === 'fr';

  return (
    <button
      onClick={() => i18n.changeLanguage(isFr ? 'en' : 'fr')}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 text-white/70 text-xs font-medium hover:bg-white/10 transition-all"
      aria-label="Change language"
    >
      <span className={isFr ? 'text-white font-bold' : ''}>FR</span>
      <span className="text-white/30">/</span>
      <span className={!isFr ? 'text-white font-bold' : ''}>EN</span>
    </button>
  );
}

// --- Navbar ---
function LandingNav() {
  const { t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const navLinks = [
    { href: '#solutions', label: t('landing.nav.solutions') },
    { href: '#platform', label: t('landing.nav.platform') },
    { href: '#how', label: t('landing.how.tag') },
    { href: '#network', label: t('landing.nav.network') },
  ];

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'bg-[#08080A]/90 backdrop-blur-2xl border-b border-white/[0.06] py-3 shadow-[0_8px_32px_rgba(0,0,0,0.4)]'
          : 'bg-transparent py-6'
      }`}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <Link to="/" className="shrink-0 flex items-center group">
            <img src={LogoWhite} alt="LYBR" className="h-7 w-auto object-contain group-hover:opacity-80 transition-opacity" />
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => (
              <a key={item.href} href={item.href} className="px-4 py-2 text-sm text-white/60 hover:text-white font-medium transition-colors rounded-lg hover:bg-white/[0.04]">
                {item.label}
              </a>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-4">
            <LandingLanguageToggle />
            <Link to="/auth" className="px-5 py-2 text-sm text-white/70 font-medium hover:text-white transition-colors">
              {t('auth.login', 'Connexion')}
            </Link>
            <Link to="/discover" className="relative px-6 py-2.5 rounded-full bg-[#FB350E] text-white text-sm font-bold transition-all hover:brightness-110 hover:shadow-[0_0_24px_rgba(251,53,14,0.5)] active:scale-95">
              {t('landing.nav.cta')}
            </Link>
          </div>

          <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden p-2 text-white/70 hover:text-white transition-colors" aria-label="Menu">
            {mobileOpen ? <Xmark className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-[#08080A]/98 backdrop-blur-2xl lg:hidden flex flex-col pt-24 px-8 pb-8">
          <div className="flex flex-col gap-2 flex-1">
            {navLinks.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="text-2xl text-white/70 hover:text-white font-medium py-3 border-b border-white/5 transition-colors">
                {item.label}
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-3 mt-8">
            <LandingLanguageToggle />
            <Link to="/auth" className="text-center py-3 text-white/70 font-medium border border-white/10 rounded-xl">
              {t('auth.login', 'Connexion')}
            </Link>
            <Link to="/discover" className="text-center py-3 bg-[#FB350E] text-white font-bold rounded-xl">
              {t('landing.nav.cta')}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

// --- Main ---
export default function HomePage() {
  const { t, i18n } = useTranslation();

  // Scroll progress bar
  const [scrollProgress, setScrollProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? (scrollTop / docHeight) * 100 : 0);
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
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  }, []);

  // Testimonials carousel
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTestimonial(prev => (prev + 1) % TESTIMONIALS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // FAQ accordion
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <div className="relative min-h-screen bg-[#08080A] text-white font-sans selection:bg-[#FB350E]/30 selection:text-white overflow-x-hidden">
      {/* Scroll progress bar */}
      <div className="fixed top-0 left-0 right-0 z-[60] h-[3px] bg-transparent pointer-events-none">
        <div className="h-full bg-[#FB350E] shadow-[0_0_8px_rgba(251,53,14,0.6)]" style={{ width: `${scrollProgress}%` }} />
      </div>

      <BackgroundGlows />
      <LandingNav />

      <main className="relative z-10 w-full">

        {/* ═══════════════ HERO ═══════════════ */}
        <section
          ref={heroRef}
          onMouseMove={handleMouseMove}
          className="relative pt-40 md:pt-52 pb-8 px-6 flex flex-col items-center text-center max-w-7xl mx-auto"
        >
          {/* Mouse-following glow */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-500 hidden md:block"
            style={{
              background: `radial-gradient(600px circle at ${mousePos.x}% ${mousePos.y}%, rgba(251,53,14,0.07), transparent 60%)`
            }}
          />

          <Reveal>
            <div className="inline-flex items-center gap-2.5 border border-white/[0.08] rounded-full px-5 py-2.5 text-sm text-white/70 bg-white/[0.03] backdrop-blur-md mb-10">
              <Shield className="w-4 h-4 text-[#FB350E]" />
              <span className="font-medium">{t('landing.hero.tag')}</span>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="text-[2.75rem] sm:text-6xl md:text-7xl lg:text-[5.25rem] font-display font-medium mb-8 leading-[1.05] max-w-5xl mx-auto">
              <span className="text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-white/50">
                {t('landing.hero.title')}
              </span>
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="text-base sm:text-lg md:text-xl text-white/45 max-w-3xl mx-auto mb-12 leading-relaxed font-sans">
              {t('landing.hero.subtitle')}
            </p>
          </Reveal>

          <Reveal delay={240} className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/discover"
              className="px-8 py-4 rounded-full bg-[#FB350E] text-white font-bold transition-all shadow-[0_4px_32px_rgba(251,53,14,0.35)] hover:shadow-[0_4px_48px_rgba(251,53,14,0.55)] hover:brightness-110 active:scale-95 flex items-center gap-2.5 text-base"
            >
              <Search className="w-4 h-4" />
              {t('landing.hero.cta_discover')}
            </Link>
            <Link
              to="/create-studio"
              className="px-8 py-4 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-white/90 font-medium transition-all flex items-center gap-2.5 text-base group backdrop-blur-sm"
            >
              {t('landing.hero.cta_host')}
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
            </Link>
          </Reveal>
        </section>

        {/* ═══════════════ PLATFORM MOCKUP ═══════════════ */}
        <section className="py-20 md:py-28 px-6">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <Reveal className="relative flex justify-center">
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-[60%] bg-gradient-to-tr from-[#29235C]/40 via-[#FB350E]/10 to-[#29235C]/20 blur-[100px] -z-10 rounded-full" />
              <img src={WebMockup} alt="LYBR Platform" className="w-full max-w-[520px] h-auto object-contain drop-shadow-[0_20px_60px_rgba(41,35,92,0.35)] relative z-0" />
            </Reveal>
            <Reveal delay={150}>
              <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
                <div className="inline-flex items-center gap-2 border border-white/[0.08] rounded-full px-4 py-2 text-xs text-white/50 bg-white/[0.03] uppercase tracking-[0.15em] mb-6">
                  <Star className="w-3.5 h-3.5 text-[#FB350E]" />
                  <span>{t('landing.mockup.tag')}</span>
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-medium mb-6 leading-[1.1]">
                  {t('landing.mockup.title')}
                </h2>
                <p className="text-base md:text-lg text-white/45 leading-relaxed font-sans mb-8 max-w-lg">
                  {t('landing.mockup.description')}
                </p>
                <Link to="/discover" className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-white text-[#08080A] hover:bg-white/90 font-bold transition-all text-sm active:scale-95 hover:shadow-[0_0_30px_rgba(255,255,255,0.15)]">
                  {t('landing.mockup.cta')} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ═══════════════ SOCIAL PROOF MARQUEE ═══════════════ */}
        <section id="network" className="py-20 border-y border-white/[0.04]">
          <div className="max-w-7xl mx-auto px-6">
            <Reveal className="flex flex-col items-center">
              <span className="text-xs font-semibold text-white/30 mb-3 uppercase tracking-[0.2em]">
                {t('landing.proof.title')}
              </span>
              <p className="text-white/40 text-sm mb-12 text-center">
                {t('landing.proof.subtitle')}<br className="hidden sm:block" />
                {t('landing.proof.subtitle2')}
              </p>
            </Reveal>
          </div>
          <div className="overflow-hidden">
            <div className="marquee-track flex">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(({ icon: Icon, key }, i) => (
                <div key={i} className="flex items-center gap-3 mx-12 shrink-0">
                  <Icon className="w-5 h-5 text-white/20" />
                  <span className="text-lg font-display font-medium text-white/40 whitespace-nowrap">{t(`landing.proof.${key}`)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ CITY MARQUEE ═══════════════ */}
        <section className="py-6 overflow-hidden border-b border-white/[0.04]">
          <div className="city-marquee-track flex">
            {[...CITIES, ...CITIES, ...CITIES, ...CITIES].map((city, i) => (
              <div key={i} className="flex items-center gap-2.5 mx-8 shrink-0">
                <LocationDot className="w-3 h-3 text-[#FB350E]/50" />
                <span className="text-sm font-medium text-white/20 uppercase tracking-[0.15em] whitespace-nowrap">{city}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ═══════════════ STATS BAR ═══════════════ */}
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
                  <div className="text-center group">
                    <div className="text-4xl md:text-5xl font-display font-medium text-white mb-2">
                      <AnimatedCounter end={stat.value} suffix={stat.suffix} />
                    </div>
                    <div className="text-sm text-white/35 font-medium uppercase tracking-wider">{stat.label}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ STUDIO SHOWCASE ═══════════════ */}
        <section id="solutions" className="py-24 px-6">
          <Reveal className="max-w-7xl mx-auto relative rounded-3xl overflow-hidden min-h-[480px] flex border border-white/[0.06] group">
            <div className="absolute inset-0 z-0">
              <img src={StudioImage} alt="Recording Studio" className="w-full h-full object-cover transition-transform duration-[20s] ease-out group-hover:scale-110 opacity-40 mix-blend-luminosity" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#08080A] via-[#08080A]/85 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08080A]/60 to-transparent" />
            </div>
            <div className="relative z-10 w-full md:w-[60%] p-10 md:p-16 lg:p-20 flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 border border-white/10 rounded-full px-4 py-2 text-sm text-white/80 bg-white/[0.06] backdrop-blur-md mb-8 w-fit">
                <Star className="w-3.5 h-3.5 text-[#FB350E]" />
                <span className="font-medium">{t('landing.showcase.tag')}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-medium mb-6 text-white leading-[1.1]">
                {t('landing.showcase.title')}
              </h2>
              <p className="text-base md:text-lg text-white/50 mb-10 max-w-lg leading-relaxed font-sans">
                {t('landing.showcase.description')}
              </p>
              <Link to="/discover" className="inline-flex items-center gap-3 w-fit px-7 py-3.5 rounded-full bg-white text-[#08080A] hover:bg-white/90 font-bold transition-all text-base hover:shadow-[0_0_40px_rgba(255,255,255,0.2)] active:scale-95">
                {t('landing.showcase.cta')} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>
        </section>

        {/* ═══════════════ FOR HOSTS ═══════════════ */}
        <section id="hosts" className="py-28 px-6">
          <div className="max-w-7xl mx-auto">
            <Reveal className="text-center mb-20">
              <span className="border border-white/[0.08] rounded-full px-4 py-1.5 text-xs text-white/40 uppercase tracking-[0.15em] mb-6 inline-block bg-white/[0.03]">
                {t('landing.hosts.tag')}
              </span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.hosts.title')}</h2>
              <p className="text-lg md:text-xl text-white/40 max-w-2xl mx-auto font-sans">{t('landing.hosts.subtitle')}</p>
            </Reveal>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: Euro, title: t('landing.hosts.earnings_title'), desc: t('landing.hosts.earnings_desc'), stat: '85%', statLabel: t('landing.hosts.earnings_stat'), color: '#FB350E' },
                { icon: Calendar, title: t('landing.hosts.slots_title'), desc: t('landing.hosts.slots_desc'), stat: '24/7', statLabel: t('landing.hosts.slots_stat'), color: '#29235C' },
                { icon: TrendUp, title: t('landing.hosts.payouts_title'), desc: t('landing.hosts.payouts_desc'), stat: 'T+2', statLabel: t('landing.hosts.payouts_stat'), color: '#10B981' },
              ].map((benefit, i) => (
                <Reveal key={i} delay={i * 120}>
                  <div className="relative group h-full">
                    <div className="absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="relative border border-white/[0.06] rounded-3xl p-8 h-full bg-white/[0.01] hover:border-white/[0.1] transition-colors duration-500">
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6" style={{ background: `${benefit.color}15`, border: `1px solid ${benefit.color}25` }}>
                        <benefit.icon className="w-6 h-6" style={{ color: benefit.color }} />
                      </div>
                      <h3 className="text-xl font-display font-medium mb-3">{benefit.title}</h3>
                      <p className="text-sm text-white/40 leading-relaxed font-sans mb-6">{benefit.desc}</p>
                      <div className="pt-5 border-t border-white/[0.06]">
                        <span className="text-3xl font-display font-medium text-white">{benefit.stat}</span>
                        <span className="text-xs text-white/30 ml-2.5">{benefit.statLabel}</span>
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={400} className="flex justify-center mt-12">
              <Link to="/create-studio" className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-white font-bold transition-all active:scale-95 group">
                {t('landing.hosts.cta')}
                <ArrowRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ═══════════════ FEATURES SECTION ═══════════════ */}
        <section id="platform" className="py-20 px-6">
          <div className="max-w-7xl mx-auto">

            <Reveal className="text-center mb-24">
              <span className="border border-white/[0.08] rounded-full px-4 py-1.5 text-xs text-white/40 uppercase tracking-[0.15em] mb-6 inline-block bg-white/[0.03]">
                {t('landing.features.tag')}
              </span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.features.title')}</h2>
              <p className="text-lg md:text-xl text-white/40 max-w-2xl mx-auto font-sans">{t('landing.features.subtitle')}</p>
            </Reveal>

            {/* Feature 1: Mobile App — Artist Experience */}
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center mb-40">
              <Reveal>
                <div className="space-y-6 max-w-xl">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#FB350E]/10 border border-[#FB350E]/20 text-[#FB350E]">
                    <Search className="w-6 h-6" />
                  </div>
                  <h3 className="text-3xl md:text-[2.75rem] font-display font-medium leading-[1.12]">
                    {t('landing.mobile.title')}
                  </h3>
                  <p className="text-base md:text-lg text-white/45 leading-relaxed font-sans">
                    {t('landing.mobile.description')}
                  </p>
                  <div className="space-y-4 bg-white/[0.02] border border-white/[0.05] p-6 rounded-2xl mt-4">
                    {[
                      { title: t('landing.mobile.search'), desc: t('landing.mobile.search_desc') },
                      { title: t('landing.mobile.ratings'), desc: t('landing.mobile.ratings_desc') },
                      { title: t('landing.mobile.favorites'), desc: t('landing.mobile.favorites_desc') },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-4">
                        <div className="mt-0.5 bg-[#29235C]/60 p-2 rounded-lg text-white shrink-0"><Check className="w-4 h-4" /></div>
                        <div>
                          <h4 className="font-bold text-white mb-0.5 text-sm">{item.title}</h4>
                          <p className="text-white/40 text-sm">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
              <Reveal delay={150} className="relative flex justify-center lg:justify-end">
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-gradient-to-tr from-[#29235C] to-[#FB350E]/60 blur-[120px] opacity-30 rounded-full" />
                <div className="relative">
                  <div className="absolute -left-16 top-[18%] p-3.5 rounded-xl bg-[#0E0E12]/90 backdrop-blur-xl border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.6)] hidden md:flex items-center gap-2.5 floating-card-1">
                    <Star className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-bold text-white">{t('landing.mobile.top_rated')}</span>
                    <span className="text-xs text-white/40">4.9</span>
                  </div>
                  <div className="absolute -right-10 bottom-[30%] p-3.5 rounded-xl bg-[#0E0E12]/90 backdrop-blur-xl border border-[#FB350E]/20 shadow-[0_8px_32px_rgba(251,53,14,0.15)] hidden md:flex items-center gap-3 z-10 floating-card-2">
                    <Heart className="w-4 h-4 text-[#FB350E]" />
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-white">{t('landing.mobile.saved')}</span>
                      <span className="text-xs text-white/40">{t('landing.mobile.saved_desc')}</span>
                    </div>
                  </div>
                  <img src={MobileMockup} alt="LYBR Mobile — Discover Studios" className="w-[300px] md:w-[360px] object-contain drop-shadow-[0_40px_80px_rgba(0,0,0,0.7)]" />
                </div>
              </Reveal>
            </div>

            {/* Feature 2: Slot Splitting */}
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center mb-40">
              <Reveal delay={150} className="order-2 lg:order-1 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-[#29235C]/20 to-[#FB350E]/10 blur-[100px] opacity-30 rounded-full" />
                <div className="relative bg-gradient-to-b from-white/[0.04] to-white/[0.01] p-[1px] rounded-3xl">
                  <div className="bg-[#0A0A0E]/80 backdrop-blur-xl rounded-3xl p-8 md:p-10 overflow-hidden">
                    <div className="border border-white/[0.05] rounded-2xl bg-white/[0.02] p-7">
                      <div className="flex justify-between items-center mb-7">
                        <div className="flex items-center gap-3">
                          <div className="w-2.5 h-2.5 rounded-full bg-[#FB350E] animate-pulse" />
                          <span className="text-white/80 font-medium">{t('landing.slots.timeline')}</span>
                        </div>
                        <span className="text-[10px] font-bold px-2.5 py-1 bg-[#29235C]/60 text-white/80 rounded-md tracking-[0.15em]">{t('landing.slots.live')}</span>
                      </div>
                      <div className="h-16 w-full bg-[#08080A] rounded-xl flex relative border border-white/[0.06] mb-5 overflow-hidden">
                        <div className="w-[30%] flex items-center justify-center text-xs font-medium text-white/25 shrink-0">10:00 - 13:00</div>
                        <div className="w-[40%] bg-gradient-to-r from-[#29235C]/80 to-[#29235C]/60 flex items-center justify-center text-xs font-bold text-white border-x-2 border-[#FB350E]/60 shadow-[inset_0_0_20px_rgba(251,53,14,0.15)] shrink-0">
                          {t('landing.slots.reserved')}
                        </div>
                        <div className="w-[30%] flex items-center justify-center text-xs font-medium text-white/25 shrink-0">17:00 - 20:00</div>
                      </div>
                      <div className="flex justify-between text-xs text-white/30 px-1">
                        <span>{t('landing.slots.precision')}</span>
                        <span>{t('landing.slots.no_conflict')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
              <Reveal className="order-1 lg:order-2">
                <div className="space-y-6 max-w-xl">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#29235C]/30 border border-[#29235C]/40 text-indigo-300">
                    <CalendarPlus className="w-6 h-6" />
                  </div>
                  <h3 className="text-3xl md:text-[2.75rem] font-display font-medium leading-[1.12]">
                    {t('landing.slots.title')}
                  </h3>
                  <p className="text-base md:text-lg text-white/45 leading-relaxed font-sans">
                    {t('landing.slots.description')}
                  </p>
                </div>
              </Reveal>
            </div>

            {/* Feature 3: Payments */}
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
              <Reveal>
                <div className="space-y-6 max-w-xl">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/15 text-emerald-400">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <h3 className="text-3xl md:text-[2.75rem] font-display font-medium leading-[1.12]">
                    {t('landing.payments.title')}
                  </h3>
                  <p className="text-base md:text-lg text-white/45 leading-relaxed font-sans mb-4">
                    {t('landing.payments.description')}
                  </p>
                  <Link to="/discover" className="inline-flex items-center gap-2 text-white/80 font-semibold transition-colors hover:text-[#FB350E] text-sm">
                    {t('landing.payments.cta')} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Reveal>
              <Reveal delay={150} className="relative">
                <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/10 to-[#29235C]/20 blur-[100px] opacity-30 rounded-full" />
                <div className="relative bg-gradient-to-b from-white/[0.04] to-white/[0.01] p-[1px] rounded-3xl">
                  <div className="bg-[#0A0A0E]/80 backdrop-blur-xl rounded-3xl p-8 md:p-10 overflow-hidden">
                    <div className="border border-white/[0.05] rounded-2xl bg-gradient-to-br from-white/[0.03] to-transparent p-7">
                      <div className="flex items-center justify-between mb-8 pb-5 border-b border-white/[0.06]">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-xl bg-[#08080A] border border-white/[0.06] flex items-center justify-center text-white">
                            <CreditCard className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-base font-bold">{t('landing.payments.stripe')}</div>
                            <div className="text-xs text-white/40">{t('landing.payments.flow')}</div>
                          </div>
                        </div>
                        <div className="text-emerald-400 text-xs font-bold px-2.5 py-1 bg-emerald-400/10 rounded-lg border border-emerald-400/15">{t('landing.payments.secured')}</div>
                      </div>
                      <div className="space-y-5">
                        <div className="flex justify-between items-end">
                          <span className="text-white/50 text-sm">{t('landing.payments.host_share')}</span>
                          <span className="text-2xl md:text-3xl font-display font-medium text-white tracking-tight">
                            <Euro className="w-5 h-5 inline-block mr-1 opacity-60" />240.50
                          </span>
                        </div>
                        <div className="w-full bg-[#08080A] h-3 rounded-full overflow-hidden border border-white/[0.06] relative">
                          <div className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-full w-[85%] rounded-full relative overflow-hidden shadow-[0_0_12px_rgba(16,185,129,0.4)]">
                            <div className="absolute inset-0 shimmer-bar" />
                          </div>
                        </div>
                        <div className="flex justify-between text-xs text-white/30 pt-1 font-medium">
                          <span>{t('landing.payments.platform_fee')}</span>
                          <span>{t('landing.payments.auto_transfer')}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>

          </div>
        </section>

        {/* ═══════════════ TESTIMONIALS ═══════════════ */}
        <section className="py-28 px-6">
          <div className="max-w-4xl mx-auto">
            <Reveal className="text-center mb-16">
              <span className="border border-white/[0.08] rounded-full px-4 py-1.5 text-xs text-white/40 uppercase tracking-[0.15em] mb-6 inline-block bg-white/[0.03]">
                {t('landing.testimonials.tag')}
              </span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.testimonials.title')}</h2>
            </Reveal>

            {/* Carousel */}
            <div className="relative overflow-hidden rounded-3xl">
              <div
                className="flex transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ transform: `translateX(-${activeTestimonial * 100}%)` }}
              >
                {TESTIMONIALS.map((testimonial, i) => (
                  <div key={i} className="w-full shrink-0 px-2">
                    <div className="bg-gradient-to-b from-white/[0.04] to-white/[0.01] p-[1px] rounded-3xl">
                      <div className="bg-[#0A0A0E]/70 backdrop-blur-xl rounded-3xl p-10 md:p-14 text-center">
                        {/* Avatar */}
                        <div
                          className="w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center text-white text-xl font-bold"
                          style={{ background: `${testimonial.color}20`, border: `2px solid ${testimonial.color}40` }}
                        >
                          {testimonial.initials}
                        </div>
                        {/* Stars */}
                        <div className="flex justify-center gap-1 mb-6">
                          {Array.from({ length: 5 }).map((_, s) => (
                            <Star key={s} className={`w-4 h-4 ${s < testimonial.rating ? 'text-amber-400' : 'text-white/10'}`} />
                          ))}
                        </div>
                        {/* Quote */}
                        <p className="text-lg md:text-xl text-white/70 leading-relaxed font-sans mb-8 max-w-2xl mx-auto italic">
                          "{t(`landing.testimonials.quote${i}`)}"
                        </p>
                        {/* Author */}
                        <div className="text-white font-bold">{testimonial.name}</div>
                        <div className="text-white/40 text-sm">{testimonial.city}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dots */}
            <div className="flex justify-center gap-2 mt-8">
              {TESTIMONIALS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveTestimonial(i)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === activeTestimonial ? 'bg-[#FB350E] w-8' : 'bg-white/20 w-2 hover:bg-white/30'
                  }`}
                  aria-label={`Testimonial ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ HOW IT WORKS ═══════════════ */}
        <section id="how" className="py-28 px-6">
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-20">
              <span className="border border-white/[0.08] rounded-full px-4 py-1.5 text-xs text-white/40 uppercase tracking-[0.15em] mb-6 inline-block bg-white/[0.03]">
                {t('landing.how.tag')}
              </span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.how.title')}</h2>
              <p className="text-lg text-white/40 max-w-xl mx-auto font-sans">{t('landing.how.subtitle')}</p>
            </Reveal>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: Search, num: '01', title: t('landing.how.step1_title'), desc: t('landing.how.step1_desc'), color: '#FB350E' },
                { icon: CreditCard, num: '02', title: t('landing.how.step2_title'), desc: t('landing.how.step2_desc'), color: '#29235C' },
                { icon: MusicNote, num: '03', title: t('landing.how.step3_title'), desc: t('landing.how.step3_desc'), color: '#FB350E' },
              ].map((step, i) => (
                <Reveal key={step.num} delay={i * 120}>
                  <div className="relative group h-full">
                    <div className="absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="relative border border-white/[0.06] rounded-3xl p-8 h-full bg-white/[0.01] hover:border-white/[0.1] transition-colors duration-500">
                      <span className="text-5xl font-display font-medium text-white/[0.04] absolute top-6 right-8">{step.num}</span>
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-6" style={{ background: `${step.color}15`, border: `1px solid ${step.color}25` }}>
                        <step.icon className="w-5 h-5" style={{ color: step.color }} />
                      </div>
                      <h3 className="text-xl font-display font-medium mb-3">{step.title}</h3>
                      <p className="text-sm text-white/40 leading-relaxed font-sans">{step.desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ FAQ ═══════════════ */}
        <section className="py-28 px-6">
          <div className="max-w-3xl mx-auto">
            <Reveal className="text-center mb-16">
              <span className="border border-white/[0.08] rounded-full px-4 py-1.5 text-xs text-white/40 uppercase tracking-[0.15em] mb-6 inline-block bg-white/[0.03]">
                {t('landing.faq.tag')}
              </span>
              <h2 className="text-4xl md:text-6xl font-display font-medium mb-6">{t('landing.faq.title')}</h2>
            </Reveal>

            <div className="space-y-3">
              {Array.from({ length: FAQ_COUNT }).map((_, i) => (
                <Reveal key={i} delay={i * 60}>
                  <div className="border border-white/[0.06] rounded-2xl bg-white/[0.01] overflow-hidden hover:border-white/[0.1] transition-colors">
                    <button
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="w-full flex items-center justify-between p-6 text-left group"
                    >
                      <span className="font-medium text-white/90 pr-4">{t(`landing.faq.q${i + 1}`)}</span>
                      {openFaq === i
                        ? <ChevronUp className="w-4 h-4 text-[#FB350E] shrink-0 transition-colors" />
                        : <ChevronDown className="w-4 h-4 text-white/30 group-hover:text-white/50 shrink-0 transition-colors" />
                      }
                    </button>
                    <div className={`overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${openFaq === i ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'}`}>
                      <p className="px-6 pb-6 text-sm text-white/40 leading-relaxed font-sans">
                        {t(`landing.faq.a${i + 1}`)}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ BOTTOM CTA (animated border) ═══════════════ */}
        <section className="py-28 px-6 relative overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[50vh] bg-[#29235C] rounded-full blur-[200px] opacity-20" />
            <div className="absolute top-1/3 right-1/4 w-[30vw] h-[30vh] bg-[#FB350E] rounded-full blur-[150px] opacity-10" />
          </div>
          <Reveal className="relative max-w-5xl mx-auto text-center">
            <div className="relative p-[1px] rounded-[2.5rem] overflow-hidden">
              {/* Spinning conic gradient border */}
              <div className="absolute inset-[-2px] conic-border-spin rounded-[2.5rem]" />
              <div className="relative bg-[#0A0A0E]/80 backdrop-blur-2xl rounded-[2.5rem] px-8 py-16 md:px-16 md:py-24 lg:px-24 lg:py-28">
                <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-medium mb-8 leading-[1.1]">
                  {t('landing.cta.title')}
                </h2>
                <p className="text-base md:text-lg text-white/45 mb-12 max-w-2xl mx-auto font-sans leading-relaxed">
                  {t('landing.cta.subtitle')}
                </p>
                <Link
                  to="/discover"
                  className="inline-flex items-center gap-2.5 px-10 py-4 rounded-full bg-[#FB350E] text-white font-bold text-lg transition-all hover:brightness-110 hover:shadow-[0_0_40px_rgba(251,53,14,0.5)] active:scale-95"
                >
                  <Search className="w-4 h-4" />
                  {t('landing.cta.button')}
                </Link>
              </div>
            </div>
          </Reveal>
        </section>

        {/* ═══════════════ FOOTER ═══════════════ */}
        <footer className="border-t border-white/[0.04] py-16 px-6 bg-[#08080A] relative z-20">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">
              <div className="col-span-2 md:col-span-1">
                <Link to="/" className="shrink-0 inline-flex items-center mb-5">
                  <img src={LogoWhite} alt="LYBR" className="h-7 opacity-60 hover:opacity-100 transition-opacity" />
                </Link>
                <p className="text-sm text-white/30 leading-relaxed max-w-[200px]">
                  {t('landing.hero.subtitle').split('.')[0]}.
                </p>
              </div>
              <div>
                <h4 className="text-sm font-bold text-white/60 mb-4 uppercase tracking-wider">{t('landing.footer.platform')}</h4>
                <div className="flex flex-col gap-2.5">
                  <Link to="/discover" className="text-sm text-white/30 hover:text-white/60 transition-colors">{t('landing.footer.discover_studios')}</Link>
                  <Link to="/create-studio" className="text-sm text-white/30 hover:text-white/60 transition-colors">{t('landing.footer.become_host')}</Link>
                  <a href="#how" className="text-sm text-white/30 hover:text-white/60 transition-colors">{t('landing.footer.how_it_works')}</a>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-bold text-white/60 mb-4 uppercase tracking-wider">{t('landing.footer.company')}</h4>
                <div className="flex flex-col gap-2.5">
                  <a href="#" className="text-sm text-white/30 hover:text-white/60 transition-colors">{t('landing.footer.about')}</a>
                  <a href="#" className="text-sm text-white/30 hover:text-white/60 transition-colors">{t('landing.footer.legal')}</a>
                  <a href="#" className="text-sm text-white/30 hover:text-white/60 transition-colors">{t('landing.footer.terms')}</a>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-bold text-white/60 mb-4 uppercase tracking-wider">{t('landing.footer.support')}</h4>
                <div className="flex flex-col gap-2.5">
                  <a href="#" className="text-sm text-white/30 hover:text-white/60 transition-colors">{t('landing.footer.help')}</a>
                  <a href="#" className="text-sm text-white/30 hover:text-white/60 transition-colors">{t('landing.footer.contact')}</a>
                  <a href="#" className="text-sm text-white/30 hover:text-white/60 transition-colors">{t('landing.footer.guide')}</a>
                </div>
              </div>
            </div>
            <div className="pt-8 border-t border-white/[0.04] flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="text-white/25 text-sm">
                &copy; {new Date().getFullYear()} LYBR. {t('landing.footer.rights')}
              </div>
              <LandingLanguageToggle />
            </div>
          </div>
        </footer>
      </main>

      {/* Global animations */}
      <style dangerouslySetInnerHTML={{ __html: `
        /* Reveal animations */
        .reveal-element {
          opacity: 0;
          transform: translateY(28px);
          transition: opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1), transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .reveal-element.revealed {
          opacity: 1;
          transform: translateY(0);
        }

        /* Floating cards */
        .floating-card-1 { animation: float1 6s ease-in-out infinite; }
        .floating-card-2 { animation: float2 7s ease-in-out infinite; }
        @keyframes float1 {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }
        @keyframes float2 {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }

        /* Shimmer bar */
        .shimmer-bar {
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
          animation: shimmer 2.5s infinite;
          transform: translateX(-100%);
        }
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }

        /* Social proof marquee */
        .marquee-track {
          animation: marquee-scroll 25s linear infinite;
        }
        @keyframes marquee-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }

        /* City marquee */
        .city-marquee-track {
          animation: city-scroll 35s linear infinite;
        }
        @keyframes city-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }

        /* Conic gradient border */
        @property --angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
        .conic-border-spin {
          background: conic-gradient(from var(--angle), #FB350E, #29235C, #FB350E, transparent, #29235C, #FB350E);
          animation: conic-spin 4s linear infinite;
        }
        @keyframes conic-spin {
          to { --angle: 360deg; }
        }

        /* Smooth scroll */
        html { scroll-behavior: smooth; }
      `}} />
    </div>
  );
}
