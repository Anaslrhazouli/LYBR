import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../lib/apiClient';
import Logo from '../assets/Logo.png';
import LogoWhite from '../assets/Logotypes blanc@4x.png';

/* ────────────────────────────────────────
   Studio placeholder images
──────────────────────────────────────── */
const STUDIO_PLACEHOLDER_IMAGES = [
  'https://www.tagvenue.com/resize/dd/c8/widen-1680-noupsize;64134-studio-a-room.jpg',
  'https://www.songwriting.net/hubfs/HomeStudio.jpg',
  'https://images.squarespace-cdn.com/content/v1/6395fb241a99b90dccad067a/ceafea87-d388-4da0-b8b7-0939d9db8f1c/mm-05112023-meadowlands-2805.jpg',
];

/* ────────────────────────────────────────
   Static data – "Ils ont choisi Lybr"
──────────────────────────────────────── */
const ARTIST_TESTIMONIALS = [
  {
    name: 'FRIEDA',
    genre: 'Pop / Soul',
    photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&h=300&fit=crop',
    quote:
      "J'ai réservé un studio via LYBR pour enregistrer mes voix et quelques arrangements piano. L'ambiance était magique, très intime, parfaite pour bosser les harmonies. J'ai adoré pouvoir filtrer les studios selon l'ambiance et lire les avis d'autres artistes avant de choisir.",
  },
  {
    name: 'KARIM',
    genre: 'Rap / Trap',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop',
    quote:
      "LYBR m'a permis de trouver un studio de qualité en moins de 10 minutes. Le processus de réservation est ultra fluide, et le studio était exactement comme décrit. Je recommande à tous les artistes qui veulent enregistrer sans prise de tête.",
  },
  {
    name: 'AMINA',
    genre: 'R&B / Neo-Soul',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop',
    quote:
      "Ce qui m'a convaincue avec LYBR, c'est la transparence : les avis, les photos réelles, les équipements listés en détail. J'ai pu comparer plusieurs studios et réserver celui qui correspondait parfaitement à mon projet artistique.",
  },
  {
    name: 'LÉON',
    genre: 'Jazz / Fusion',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop',
    quote:
      "En tant que jazzman, j'ai besoin d'une acoustique irréprochable. Grâce à LYBR, j'ai trouvé un studio avec un piano à queue et un traitement acoustique parfait. La réservation en ligne m'a fait gagner un temps précieux.",
  },
  {
    name: 'YASMINE',
    genre: 'Électro / Ambient',
    photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&h=300&fit=crop',
    quote:
      "LYBR est devenu mon outil indispensable pour mes sessions de production. L'interface est claire, les studios sont variés et la qualité est toujours au rendez-vous. Une vraie révolution pour les artistes indépendants à Lyon.",
  },
];

/* ────────────────────────────────────────
   Star icon (purple, matches Figma)
──────────────────────────────────────── */
function StarIcon({ className = 'w-8 h-8' }) {
  return (
    <svg viewBox="0 0 50 50" fill="#867EC8" className={className}>
      <path d="M25 0 L31 18 L50 19 L35 31 L39 50 L25 40 L11 50 L15 31 L0 19 L19 18 Z" />
    </svg>
  );
}

/* ────────────────────────────────────────
   Chevron icons for slider navigation
──────────────────────────────────────── */
function ChevronLeft({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}
function ChevronRight({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/* ────────────────────────────────────────
   Horizontal studio card slider
──────────────────────────────────────── */
function StudioSlider({ studios, loading }) {
  const scrollRef = useRef(null);

  const scroll = (dir) => {
    if (!scrollRef.current) return;
    const amount = 355; // card width + gap
    scrollRef.current.scrollBy({ left: dir * amount, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="flex gap-5 overflow-hidden">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="min-w-[335px] h-[418px] rounded-lg bg-white animate-pulse" />
        ))}
      </div>
    );
  }

  if (!studios?.length) {
    return (
      <div className="text-center py-16 text-[#6b7280]">
        Aucun studio disponible pour le moment
      </div>
    );
  }

  return (
    <div className="relative group/slider">
      <button
        onClick={() => scroll(-1)}
        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center opacity-0 group-hover/slider:opacity-100 transition-opacity hover:bg-[#F2F4F5]"
      >
        <ChevronLeft className="w-5 h-5 text-primary" />
      </button>

      <div
        ref={scrollRef}
        className="flex gap-5 overflow-x-auto scrollbar-hide scroll-smooth"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {studios.map((studio) => (
          <Link
            key={studio.id}
            to={`/studios/${studio.id}`}
            className="min-w-[335px] max-w-[335px] bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow flex flex-col overflow-hidden"
          >
            {/* Image */}
            <div className="h-[235px] overflow-hidden relative">
              <img
                src={studio.images?.[0] || STUDIO_PLACEHOLDER_IMAGES[Math.abs(studio.id?.charCodeAt(0) || 0) % STUDIO_PLACEHOLDER_IMAGES.length]}
                alt={studio.name}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              />
              {/* Star badge */}
              <div className="absolute top-4 right-4">
                <StarIcon className="w-8 h-8" />
              </div>
            </div>

            {/* Card body */}
            <div className="p-4 flex flex-col flex-1 gap-1">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-medium text-[#0A0A0B] truncate" style={{ fontFamily: 'Poppins, sans-serif' }}>
                  {studio.name}
                </h3>
                <span className="text-base text-[#0A0A0B] ml-2 shrink-0" style={{ fontFamily: 'Poppins, sans-serif' }}>
                  {(studio.address?.city) || 'Lyon'}
                </span>
              </div>
              <span className="text-sm text-accent" style={{ fontFamily: 'Poppins, sans-serif' }}>
                {studio.priceHour ? `${studio.priceHour}€/heure` : ''}
              </span>
              <span className="text-sm text-black mt-1" style={{ fontFamily: 'Poppins, sans-serif' }}>
                {studio.slots?.length || 0} créneaux disponibles cette semaine
              </span>
              <button className="mt-auto w-full py-3 bg-primary text-white rounded-lg text-base font-normal hover:bg-primary/90 transition-colors" style={{ fontFamily: 'Poppins, sans-serif' }}>
                Réserver
              </button>
            </div>
          </Link>
        ))}
      </div>

      <button
        onClick={() => scroll(1)}
        className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center opacity-0 group-hover/slider:opacity-100 transition-opacity hover:bg-[#F2F4F5]"
      >
        <ChevronRight className="w-5 h-5 text-primary" />
      </button>
    </div>
  );
}

/* ────────────────────────────────────────
   Testimonial slider
──────────────────────────────────────── */
function TestimonialSlider() {
  const [active, setActive] = useState(0);
  const total = ARTIST_TESTIMONIALS.length;

  const go = (dir) => {
    setActive((prev) => (prev + dir + total) % total);
  };

  const artist = ARTIST_TESTIMONIALS[active];

  return (
    <div className="relative max-w-[1100px] mx-auto">
      {/* Main card */}
      <div
        className="relative rounded-2xl overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
          minHeight: 380,
        }}
      >
        {/* Large quote watermark */}
        <div
          className="absolute top-4 right-8 text-white/10 select-none pointer-events-none"
          style={{ fontFamily: 'Overpass, sans-serif', fontSize: 200, lineHeight: '1' }}
        >
          &ldquo;
        </div>

        <div className="relative z-10 flex items-stretch p-10 gap-10">
          {/* Artist photo */}
          <div className="shrink-0">
            <img
              src={artist.photo}
              alt={artist.name}
              className="w-[144px] h-[160px] rounded-xl object-cover shadow-lg"
            />
          </div>

          {/* Text content */}
          <div className="flex flex-col justify-center flex-1 min-w-0">
            {/* Name + genre */}
            <div className="mb-4">
              <h4
                className="text-xl font-semibold text-accent mb-1"
                style={{ fontSize: 20, letterSpacing: '0.5px' }}
              >
                {artist.name}
              </h4>
              <p className="text-sm text-white/60" style={{ fontSize: 14 }}>
                {artist.genre}
              </p>
            </div>

            {/* Quote */}
            <p
              className="text-white leading-7"
              style={{ fontSize: 16, lineHeight: '28px' }}
            >
              &laquo; {artist.quote} &raquo;
            </p>
          </div>
        </div>
      </div>

      {/* Navigation + dots */}
      <div className="flex items-center justify-center gap-4 mt-8">
        <button
          onClick={() => go(-1)}
          className="w-[46px] h-[46px] rounded-full border-2 border-primary flex items-center justify-center hover:bg-primary hover:text-white transition-colors text-primary"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Dots */}
        <div className="flex gap-2">
          {ARTIST_TESTIMONIALS.map((_, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                i === active ? 'bg-accent w-7' : 'bg-primary/30 hover:bg-primary/50'
              }`}
            />
          ))}
        </div>

        <button
          onClick={() => go(1)}
          className="w-[46px] h-[46px] rounded-full border-2 border-primary flex items-center justify-center hover:bg-primary hover:text-white transition-colors text-primary"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════
   HOME PAGE – Main Component
════════════════════════════════════════ */
export default function HomePage() {
  const { t } = useTranslation();
  const { data: topRated, isLoading: loadingTopRated } = useQuery({
    queryKey: ['studios', 'top-rated'],
    queryFn: () => apiClient.get('/studios/landing/top-rated').then((r) => r.data),
  });

  const { data: recentlyBooked, isLoading: loadingRecent } = useQuery({
    queryKey: ['studios', 'recently-booked'],
    queryFn: () => apiClient.get('/studios/landing/recently-booked').then((r) => r.data),
  });

  return (
    <div className="min-h-screen bg-[#F1F3F4]" style={{ fontFamily: 'Poppins, sans-serif' }}>

      {/* ═══════════════════════════════════
          NAVBAR
      ═══════════════════════════════════ */}
      <nav className="w-full h-[120px] bg-[#0A0A0B] flex items-center px-[237px] fixed top-0 left-0 right-0 z-50">
        <Link to="/" className="shrink-0">
          <img src={LogoWhite} alt="LYBR" className="h-16 w-auto object-contain" />
        </Link>

        <div className="flex items-center gap-12 ml-auto">
          <Link to="/" className="text-xl font-semibold text-white hover:text-accent transition-colors">
            Accueil
          </Link>
          <Link to="/discover" className="text-xl font-semibold text-white hover:text-accent transition-colors">
            Découvrir
          </Link>
          <Link to="/discover" className="text-xl font-semibold text-accent transition-colors">
            Rechercher un studio
          </Link>
        </div>
      </nav>

      {/* ═══════════════════════════════════
          HERO SECTION
      ═══════════════════════════════════ */}
      <section className="relative w-full h-[1080px] flex items-center justify-center overflow-hidden">
        {/* Background image */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://sae.edu.au/wp-content/uploads/2024/10/SAE-Music-vs-Audio-Hero-Header.jpg?ver=1729817761)',
          }}
        />
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black/60" />

        {/* Content */}
        <div className="relative z-10 text-center max-w-[1440px] px-4">
          <h1
            className="text-5xl font-bold text-white leading-[72px] mb-4"
            style={{ fontSize: 48 }}
          >
            Gérez et valorisez votre studio sur Lybr
          </h1>
          <p className="text-xl font-medium text-white mb-8" style={{ fontSize: 20 }}>
            Mettez votre espace en location, optimisez sa visibilité et recevez des réservations en toute simplicité
          </p>
          <Link
            to="/discover"
            className="inline-flex items-center justify-center px-12 py-4 bg-accent text-white text-xl font-medium rounded-lg hover:bg-accent/90 transition-colors"
            style={{ fontSize: 20, height: 56, minWidth: 325 }}
          >
            Rechercher un studio
          </Link>
        </div>
      </section>

      {/* ═══════════════════════════════════
          STUDIOS PREMIUM À LYON
      ═══════════════════════════════════ */}
      <section className="px-[240px] pt-[120px] pb-8">
        <div className="flex items-center gap-4 mb-10">
          <StarIcon className="w-[50px] h-[50px]" />
          <h2 className="text-4xl font-bold text-black" style={{ fontSize: 36, lineHeight: '54px' }}>
            Studios Premium à Lyon
          </h2>
        </div>
        <StudioSlider studios={topRated} loading={loadingTopRated} />
      </section>

      {/* ═══════════════════════════════════
          RÉCEMMENT MIS EN LOCATION
      ═══════════════════════════════════ */}
      <section className="px-[240px] pt-16 pb-16" style={{ backgroundColor: '#F8F9FA' }}>
        <h2 className="text-4xl font-bold text-black mb-10" style={{ fontSize: 36, lineHeight: '54px' }}>
          Récemment mis en location
        </h2>
        <StudioSlider studios={recentlyBooked} loading={loadingRecent} />
      </section>

      {/* ═══════════════════════════════════
          LES ÉTAPES DE LA RÉSERVATION
      ═══════════════════════════════════ */}
      <section className="relative w-full overflow-hidden" style={{ minHeight: 796 }}>
        {/* Background – B&W + blur */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://online.berklee.edu/takenote/wp-content/uploads/2020/11/what_music_producers_do_article_image_2020.jpg)',
            filter: 'grayscale(100%) blur(6px)',
            transform: 'scale(1.05)',
          }}
        />
        <div className="absolute inset-0 bg-black/75" />

        {/* Content */}
        <div className="relative z-10 px-[240px] py-16">
          <h2
            className="text-4xl font-semibold text-white text-center mb-16"
            style={{ fontSize: 36, lineHeight: '54px' }}
          >
            Les étapes de la réservation
          </h2>

          <div className="flex gap-16 items-start">
            {/* Steps */}
            <div className="flex-1 space-y-4">
              {/* Step 1 */}
              <div className="flex items-start gap-6">
                <span className="text-accent font-bold shrink-0" style={{ fontSize: 125, lineHeight: '188px' }}>
                  1.
                </span>
                <div className="pt-14">
                  <h3 className="text-xl font-medium text-white mb-2" style={{ fontSize: 20, lineHeight: '30px' }}>
                    Choisis ton studio
                  </h3>
                  <p className="text-base text-white" style={{ fontSize: 16, lineHeight: '24px' }}>
                    Découvre une sélection de studios d&apos;enregistrement d&apos;exception, filtrables selon tes critères, pour trouver l&apos;environnement créatif idéal.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-6">
                <span className="text-accent font-bold shrink-0" style={{ fontSize: 125, lineHeight: '188px' }}>
                  2.
                </span>
                <div className="pt-14">
                  <h3 className="text-xl font-medium text-white mb-2" style={{ fontSize: 20, lineHeight: '30px' }}>
                    Réserve en ligne
                  </h3>
                  <p className="text-base text-white" style={{ fontSize: 16, lineHeight: '24px' }}>
                    Découvre une sélection de studios d&apos;enregistrement d&apos;exception, filtrables selon tes critères, pour trouver l&apos;environnement créatif idéal.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start gap-6">
                <span className="text-accent font-bold shrink-0" style={{ fontSize: 125, lineHeight: '188px' }}>
                  3.
                </span>
                <div className="pt-14">
                  <h3 className="text-xl font-medium text-white mb-2" style={{ fontSize: 20, lineHeight: '30px' }}>
                    Enregistre, créer et produis
                  </h3>
                  <p className="text-base text-white" style={{ fontSize: 16, lineHeight: '24px' }}>
                    Le jour de ta session, profite d&apos;un studio haut de gamme et d&apos;un accompagnement expert pour sublimer ta créativité et ton son.
                  </p>
                </div>
              </div>
            </div>

            {/* Right image */}
            <div className="shrink-0">
              <img
                src="https://kajabi-storefronts-production.kajabi-cdn.com/kajabi-storefronts-production/blogs/2147484495/images/TAB8ObQJSNyZ2eAWodiJ_How_to_Record_Vocals_at_Home_Like_a_Pro_-_Levels_Music_Production_online_courses_coaching_community.png"
                alt="Studio"
                className="rounded-lg border-2 border-white object-cover"
                style={{ width: 600, height: 401 }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          POURQUOI CHOISIR LYBR ?
      ═══════════════════════════════════ */}
      <section className="px-[240px] py-24">
        <h2
          className="text-4xl font-bold text-black text-center mb-16"
          style={{ fontSize: 36, lineHeight: '54px' }}
        >
          Pourquoi choisir Lybr ?
        </h2>

        <div className="grid grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <img
              src="https://www.udmusic.org/wp-content/uploads/2022/05/UD_Talent-House_web-45c.jpg"
              alt="Studio équipé"
              className="w-full object-cover"
              style={{ height: 322 }}
            />
            <div className="p-5 text-center">
              <h3 className="text-xl font-medium text-[#FB350E] mb-3" style={{ fontSize: 20, lineHeight: '30px' }}>
                Studio entièrement équipés
              </h3>
              <p className="text-base text-black" style={{ fontSize: 16, lineHeight: '24px' }}>
                Profite d&apos;espaces professionnels avec micros haut de gamme, cabine traitée acoustiquement et tout le matériel nécessaire pour enregistrer, mixer ou produire dans les meilleures conditions.
              </p>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <img
              src="https://img.freepik.com/free-photo/closeup-calendar-app_116348-5.jpg?semt=ais_user_personalization&w=740&q=80"
              alt="Réservation"
              className="w-full object-cover"
              style={{ height: 322 }}
            />
            <div className="p-5 text-center">
              <h3 className="text-xl font-medium text-[#FB350E] mb-3" style={{ fontSize: 20, lineHeight: '30px' }}>
                Réservation simple et rapide
              </h3>
              <p className="text-base text-black" style={{ fontSize: 16, lineHeight: '24px' }}>
                Réserve votre session en quelques clics grâce à une interface claire et intuitive. Choisis ton créneau, valide, et c&apos;est parti.
              </p>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <img
              src="https://s.wsj.net/public/resources/images/PJ-AV866A_OFFTR_G_20100707173823.jpg"
              alt="Emplacement"
              className="w-full object-cover"
              style={{ height: 322 }}
            />
            <div className="p-5 text-center">
              <h3 className="text-xl font-medium text-[#FB350E] mb-3" style={{ fontSize: 20, lineHeight: '30px' }}>
                Emplacements pratiques
              </h3>
              <p className="text-base text-black" style={{ fontSize: 16, lineHeight: '24px' }}>
                Nos studios sont situés dans des zones faciles d&apos;accès, proches des transports et du centre de Lyon, pour t&apos;offrir une expérience simple dès ton arrivée.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          ABONNEMENT PREMIUM
      ═══════════════════════════════════ */}
      <section className="px-[240px] pb-24">
        <div className="relative bg-white rounded-2xl shadow-lg flex" style={{ minHeight: 520 }}>
          {/* Star peeking out top-right */}
          <div className="absolute -top-5 -right-5 z-10">
            <StarIcon className="w-[70px] h-[70px] drop-shadow-lg" />
          </div>

          {/* Left image */}
          <img
            src="https://images.squarespace-cdn.com/content/v1/6395fb241a99b90dccad067a/ceafea87-d388-4da0-b8b7-0939d9db8f1c/mm-05112023-meadowlands-2805.jpg"
            alt="Premium studio"
            className="object-cover rounded-l-2xl shrink-0"
            style={{ width: 520 }}
          />

          {/* Right content */}
          <div className="flex-1 py-8 px-10 flex flex-col">
            <h2
              className="font-bold text-black mb-2"
              style={{ fontSize: 28, lineHeight: '38px' }}
            >
              Abonnement premium
            </h2>

            <p className="font-medium text-black/80 mb-5" style={{ fontSize: 15, lineHeight: '24px' }}>
              Un abonnement exclusif conçu pour les propriétaires de studios souhaitant gagner en visibilité et attirer plus d&apos;artistes.
            </p>

            {/* Feature 1 */}
            <div className="mb-4">
              <h3 className="font-medium text-[#867EC8] mb-1" style={{ fontSize: 16, lineHeight: '24px' }}>
                Booste la visibilité de ton studio
              </h3>
              <p className="text-black/70" style={{ fontSize: 14, lineHeight: '22px' }}>
                Offre à ton studio une mise en avant exclusive sur la page d&apos;accueil et dans les résultats de recherche. Position prioritaire, affichage optimisé et visibilité accrue.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="mb-6">
              <h3 className="font-medium text-[#867EC8] mb-1" style={{ fontSize: 16, lineHeight: '24px' }}>
                Un avantage simple et flexible
              </h3>
              <p className="text-black/70" style={{ fontSize: 14, lineHeight: '22px' }}>
                L&apos;abonnement premium s&apos;active en quelques clics, sans engagement long. Active ou désactive l&apos;option selon tes besoins.
              </p>
            </div>

            {/* CTA */}
            <button
              className="mt-auto w-full py-4 bg-[#29235C] text-white rounded-lg font-medium hover:bg-[#1e1947] transition-colors"
              style={{ fontSize: 16, lineHeight: '24px' }}
            >
              Passer premium
            </button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          ILS ONT CHOISI LYBR
      ═══════════════════════════════════ */}
      <section className="px-[240px] pb-24">
        <h2
          className="text-4xl font-bold text-black text-center mb-12"
          style={{ fontSize: 36, lineHeight: '54px' }}
        >
          Ils ont choisi Lybr
        </h2>
        <TestimonialSlider />
      </section>

      {/* ═══════════════════════════════════
          FOOTER
      ═══════════════════════════════════ */}
      <footer className="w-full bg-black" style={{ minHeight: 435 }}>
        <div className="flex">
          {/* Left info block */}
          <div className="w-[435px] min-h-[435px] bg-white p-6 flex flex-col justify-center" style={{ marginLeft: 240 }}>
            <p
              className="text-lg font-medium text-black mb-8 text-justify leading-7"
              style={{ fontSize: 18, lineHeight: '27px' }}
            >
              Sur LYBR, nous mettons en relation les artistes avec des studios d&apos;enregistrement professionnels, pour une réservation rapide, fluide et inspirante. Que tu sois un musicien solo, un groupe ou un créateur sonore, LYBR t&apos;aide à trouver l&apos;espace idéal pour exprimer ton talent.
            </p>

            <div className="space-y-4">
              {/* Address */}
              <div className="flex items-center gap-6">
                <svg viewBox="0 0 22 25" fill="#222222" className="w-[22px] h-[25px] shrink-0">
                  <path d="M11 0C4.925 0 0 4.925 0 11c0 7.5 11 14 11 14s11-6.5 11-14c0-6.075-4.925-11-11-11zm0 15a4 4 0 110-8 4 4 0 010 8z" />
                </svg>
                <span className="text-base text-black" style={{ fontSize: 16 }}>
                  123 Rue du Studio, Lyon, France
                </span>
              </div>

              {/* Phone */}
              <div className="flex items-center gap-6">
                <svg viewBox="0 0 25 25" fill="#222222" className="w-[25px] h-[25px] shrink-0">
                  <path d="M5 1a2 2 0 00-2 2v18a2 2 0 002 2h14a2 2 0 002-2V3a2 2 0 00-2-2H5zm7 20a1.5 1.5 0 110-3 1.5 1.5 0 010 3z" />
                </svg>
                <span className="text-base text-black" style={{ fontSize: 16 }}>
                  +33 20 8339 6060
                </span>
              </div>

              {/* Email */}
              <div className="flex items-center gap-6">
                <svg viewBox="0 0 25 19" fill="#222222" className="w-[25px] h-[19px] shrink-0">
                  <rect width="25" height="19" rx="3" />
                  <path d="M0 3l12.5 8L25 3" fill="none" stroke="white" strokeWidth="2" />
                </svg>
                <span className="text-base text-black" style={{ fontSize: 16 }}>
                  Contact@lybr.fr
                </span>
              </div>
            </div>
          </div>

          {/* Right footer content */}
          <div className="flex-1 px-16 py-12 text-white">
            {/* Social + Logo row */}
            <div className="flex items-start justify-between mb-8">
              <div>
                <p className="text-base mb-3" style={{ fontSize: 16, letterSpacing: '0.24px' }}>
                  {t('footer.followUs')}
                </p>
                <div className="flex gap-4">
                  {/* Instagram */}
                  <span className="w-[50px] h-[50px] border border-white rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer">
                    <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" className="w-6 h-6">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <circle cx="12" cy="12" r="5" />
                      <circle cx="17.5" cy="6.5" r="1.5" fill="white" stroke="none" />
                    </svg>
                  </span>
                  {/* TikTok */}
                  <span className="w-[50px] h-[50px] border border-white rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer">
                    <svg viewBox="0 0 24 24" fill="white" className="w-6 h-6">
                      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 00-.79-.05A6.34 6.34 0 003.15 15.2a6.34 6.34 0 0010.86 4.48V13.2a8.16 8.16 0 005.58 2.2V12a4.85 4.85 0 01-3.77-1.54V6.69h3.77z" />
                    </svg>
                  </span>
                </div>
              </div>

              {/* LYBR Logo */}
              <div className="flex items-center">
                <img src={Logo} alt="LYBR" className="h-24 w-auto object-contain" />
              </div>
            </div>

            {/* Divider */}
            <div className="w-full h-px bg-white/30 mb-8" />

            {/* Footer columns */}
            <div className="flex gap-24">
              {/* Entreprise */}
              <div>
                <h4 className="text-lg font-medium text-[#FB350E] mb-3" style={{ fontSize: 18, letterSpacing: '0.27px' }}>
                  {t('footer.company')}
                </h4>
                <ul className="space-y-2">
                  <li>
                    <span className="text-base text-white hover:text-[#FB350E] transition-colors cursor-pointer" style={{ fontSize: 16, letterSpacing: '0.24px' }}>
                      {t('footer.legalNotice')}
                    </span>
                  </li>
                  <li>
                    <span className="text-base text-white hover:text-[#FB350E] transition-colors cursor-pointer" style={{ fontSize: 16, letterSpacing: '0.24px' }}>
                      {t('footer.termsConditions')}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Découvrir */}
              <div>
                <h4 className="text-lg font-medium text-[#FB350E] mb-3" style={{ fontSize: 18, letterSpacing: '0.27px' }}>
                  {t('footer.discover')}
                </h4>
                <ul className="space-y-2">
                  <li>
                    <Link to="/" className="text-base text-white hover:text-[#FB350E] transition-colors" style={{ fontSize: 16, letterSpacing: '0.24px' }}>
                      {t('footer.home')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/discover" className="text-base text-white hover:text-[#FB350E] transition-colors" style={{ fontSize: 16, letterSpacing: '0.24px' }}>
                      {t('footer.searchStudio')}
                    </Link>
                  </li>
                  <li>
                    <span className="text-base text-white hover:text-[#FB350E] transition-colors cursor-pointer" style={{ fontSize: 16, letterSpacing: '0.24px' }}>
                      {t('footer.rentStudio')}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Support */}
              <div>
                <h4 className="text-lg font-medium text-[#FB350E] mb-3" style={{ fontSize: 18, letterSpacing: '0.27px' }}>
                  {t('footer.support')}
                </h4>
                <ul className="space-y-2">
                  <li>
                    <span className="text-base text-white hover:text-[#FB350E] transition-colors cursor-pointer" style={{ fontSize: 16, letterSpacing: '0.24px' }}>
                      {t('footer.bookingGuide')}
                    </span>
                  </li>
                  <li>
                    <span className="text-base text-white hover:text-[#FB350E] transition-colors cursor-pointer" style={{ fontSize: 16, letterSpacing: '0.24px' }}>
                      {t('footer.howItWorks')}
                    </span>
                  </li>
                  <li>
                    <span className="text-base text-white hover:text-[#FB350E] transition-colors cursor-pointer" style={{ fontSize: 16, letterSpacing: '0.24px' }}>
                      {t('footer.contactSupport')}
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
