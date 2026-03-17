import { useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  StatusBar,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useAnimatedScrollHandler,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  interpolate,
  Extrapolation,
  Easing,
  type SharedValue,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors } from '../../src/theme';
import { Logo } from '../../src/components/ui';
import {
  Search,
  LocationDot,
  Star,
  Headphones,
  CreditCard,
  CalendarPlus,
  Check,
  MusicNote,
  Microphone,
  RecordVinyl,
  Drum,
  Bell,
  ChevronLeft,
  Euro,
  QrCode,
  CheckCircle,
  ChevronRight,
} from '../../src/components/icons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const L = colors.landing;

// --- Page Data (5 pages) ---
const PAGES = [
  {
    tagIcon: Search,
    tagText: 'Découvrir',
    headline: 'Trouvez votre\nstudio idéal',
    body: 'Parcourez des studios vérifiés autour de vous. Filtrez par ville, prix, équipement et disponibilités.',
    visual: 'discover' as const,
  },
  {
    tagIcon: CalendarPlus,
    tagText: 'Réserver',
    headline: 'Réservez en\nquelques secondes',
    body: 'Choisissez votre créneau, payez en ligne via Stripe, et votre session est confirmée instantanément.',
    visual: 'booking' as const,
  },
  {
    tagIcon: MusicNote,
    tagText: 'Créer',
    headline: 'Créez sans\nlimites',
    body: 'Enregistrement, mixage, production — accédez à des espaces professionnels pensés pour la musique.',
    visual: 'studio' as const,
  },
  {
    tagIcon: Euro,
    tagText: 'Héberger',
    headline: 'Gérez votre\nstudio facilement',
    body: 'Publiez votre studio, gérez vos créneaux, recevez des réservations et scannez les QR codes à l\'arrivée.',
    visual: 'host' as const,
  },
  {
    tagIcon: Star,
    tagText: 'Commencer',
    headline: 'Votre musique\ncommence ici',
    body: 'Rejoignez la communauté LYBR et accédez aux meilleurs studios de France, en quelques clics.',
    visual: 'cta' as const,
  },
];

const PAGE_COUNT = PAGES.length;

// ==========================================================
// Glow Orb (SVG radial gradient)
// ==========================================================
function GlowOrb({
  cx, cy, rx, ry, color, opacity: baseOpacity, breathing = false, breathDuration = 5000,
}: {
  cx: string; cy: string; rx: string; ry: string;
  color: string; opacity: number; breathing?: boolean; breathDuration?: number;
}) {
  const animOpacity = useSharedValue(baseOpacity);

  useEffect(() => {
    if (breathing) {
      animOpacity.value = withRepeat(
        withSequence(
          withTiming(baseOpacity * 1.25, { duration: breathDuration, easing: Easing.inOut(Easing.ease) }),
          withTiming(baseOpacity * 0.75, { duration: breathDuration, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
    }
  }, []);

  const style = useAnimatedStyle(() => ({ opacity: animOpacity.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={`g-${color}-${cx}`} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={color} stopOpacity="1" />
            <Stop offset="100%" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#g-${color}-${cx})`} />
      </Svg>
    </Animated.View>
  );
}

// ==========================================================
// Glow Background
// ==========================================================
function GlowBackground() {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: L.bg }]} pointerEvents="none">
      <GlowOrb cx="20%" cy="15%" rx="45%" ry="35%" color={L.glowPurple} opacity={0.4} breathing breathDuration={6000} />
      <GlowOrb cx="85%" cy="10%" rx="35%" ry="30%" color={L.glowRed} opacity={0.12} breathing breathDuration={5000} />
      <GlowOrb cx="50%" cy="45%" rx="30%" ry="25%" color={L.glowPurple} opacity={0.2} breathing breathDuration={7000} />
      <GlowOrb cx="75%" cy="80%" rx="25%" ry="20%" color={L.glowRed} opacity={0.1} breathing breathDuration={4500} />
    </View>
  );
}

// ==========================================================
// Swipe Hint (animated arrow on first page)
// ==========================================================
function SwipeHint({ scrollX }: { scrollX: SharedValue<number> }) {
  const translateX = useSharedValue(0);

  useEffect(() => {
    translateX.value = withRepeat(
      withSequence(
        withTiming(10, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, []);

  const animStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollX.value,
      [0, SCREEN_WIDTH * 0.3],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ translateX: translateX.value }],
      pointerEvents: opacity < 0.1 ? 'none' : 'auto',
    } as any;
  });

  return (
    <Animated.View style={[styles.swipeHint, animStyle]}>
      <ChevronRight size={12} color={L.textDim} />
      <ChevronRight size={12} color={L.textMuted} />
    </Animated.View>
  );
}

// ==========================================================
// Glass Pill (tag component)
// ==========================================================
function GlassPill({ icon: Icon, text }: {
  icon: React.FC<{ size?: number; color?: string }>;
  text: string;
}) {
  return (
    <View style={styles.glassPill}>
      <Icon size={12} color={L.glowRed} />
      <Text style={styles.glassPillText}>{text}</Text>
    </View>
  );
}

// ==========================================================
// Floating Icon (with X + Y float for natural movement)
// ==========================================================
function FloatingIcon({
  icon: Icon, size, color, top, left, delay = 0,
  amplitudeY = 12, amplitudeX = 6, durationY = 4000, durationX = 5000,
}: {
  icon: React.FC<{ size?: number; color?: string }>;
  size: number; color: string;
  top: number; left: number;
  delay?: number;
  amplitudeY?: number; amplitudeX?: number;
  durationY?: number; durationX?: number;
}) {
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);

  useEffect(() => {
    const startAnimation = () => {
      translateY.value = withRepeat(
        withSequence(
          withTiming(-amplitudeY, { duration: durationY, easing: Easing.inOut(Easing.ease) }),
          withTiming(amplitudeY * 0.6, { duration: durationY * 0.8, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: durationY * 0.5, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
      translateX.value = withRepeat(
        withSequence(
          withTiming(amplitudeX, { duration: durationX, easing: Easing.inOut(Easing.ease) }),
          withTiming(-amplitudeX, { duration: durationX, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
    };
    const timeout = setTimeout(startAnimation, delay);
    return () => clearTimeout(timeout);
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { translateX: translateX.value }],
  }));

  return (
    <Animated.View style={[styles.floatingIconWrap, { top, left }, animStyle]}>
      <View style={styles.floatingIconGlass}>
        <Icon size={size} color={color} />
      </View>
    </Animated.View>
  );
}

// ==========================================================
// Center Icon (with pulse)
// ==========================================================
function CenterPulseIcon({
  icon: Icon, size, color, glowColor,
}: {
  icon: React.FC<{ size?: number; color?: string }>;
  size: number; color: string; glowColor?: string;
}) {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <View style={styles.centerIconContainer}>
      {glowColor && (
        <View style={styles.centerGlowWrap} pointerEvents="none">
          <Svg width={140} height={140}>
            <Defs>
              <RadialGradient id="center-glow" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor={glowColor} stopOpacity="0.35" />
                <Stop offset="100%" stopColor={glowColor} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Ellipse cx="70" cy="70" rx="70" ry="70" fill="url(#center-glow)" />
          </Svg>
        </View>
      )}
      <Animated.View style={[styles.centerIconCircle, animStyle]}>
        <Icon size={size} color={color} />
      </Animated.View>
    </View>
  );
}

// ==========================================================
// Visual: Discover (search constellation)
// ==========================================================
function VisualDiscover() {
  const containerW = SCREEN_WIDTH * 0.7;
  return (
    <View style={styles.visualContainer}>
      <CenterPulseIcon icon={Search} size={28} color="#FFFFFF" glowColor={L.glowPurple} />
      <FloatingIcon icon={LocationDot} size={14} color={L.glowRed} top={10} left={25} delay={0} amplitudeY={14} amplitudeX={8} durationY={4200} durationX={5400} />
      <FloatingIcon icon={Star} size={13} color="#FBBF24" top={35} left={containerW - 60} delay={500} amplitudeY={12} amplitudeX={7} durationY={3800} durationX={4800} />
      <FloatingIcon icon={Headphones} size={14} color={L.textMuted} top={140} left={20} delay={1000} amplitudeY={10} amplitudeX={5} durationY={4500} durationX={5200} />
      <FloatingIcon icon={MusicNote} size={12} color={L.textDim} top={145} left={containerW - 50} delay={700} amplitudeY={15} amplitudeX={9} durationY={3600} durationX={4600} />
    </View>
  );
}

// ==========================================================
// Visual: Booking (3-step glass cards, no left borders)
// ==========================================================
function StepCard({
  icon: Icon, num, label, iconBg, offsetTop,
}: {
  icon: React.FC<{ size?: number; color?: string }>;
  num: string; label: string; iconBg: string; offsetTop: number;
}) {
  return (
    <View style={[styles.stepCard, { marginTop: offsetTop }]}>
      <View style={[styles.stepIconWrap, { backgroundColor: iconBg }]}>
        <Icon size={14} color="#FFFFFF" />
      </View>
      <View style={styles.stepTextWrap}>
        <Text style={styles.stepNum}>{num}</Text>
        <Text style={styles.stepLabel}>{label}</Text>
      </View>
    </View>
  );
}

function VisualBooking() {
  return (
    <View style={styles.visualContainer}>
      <View style={styles.stepsWrap}>
        <StepCard icon={CalendarPlus} num="01" label="Choisir" iconBg="rgba(41,35,92,0.6)" offsetTop={0} />
        <StepCard icon={CreditCard} num="02" label="Payer" iconBg="rgba(251,53,14,0.5)" offsetTop={10} />
        <StepCard icon={Check} num="03" label="Confirmé" iconBg="rgba(34,197,94,0.5)" offsetTop={10} />
      </View>
    </View>
  );
}

// ==========================================================
// Visual: Studio (music icons cloud)
// ==========================================================
function VisualStudio() {
  const containerW = SCREEN_WIDTH * 0.7;
  return (
    <View style={styles.visualContainer}>
      <CenterPulseIcon icon={Microphone} size={28} color="#FFFFFF" glowColor={L.glowRed} />
      <FloatingIcon icon={MusicNote} size={14} color={L.glowRed} top={10} left={containerW - 55} delay={0} amplitudeY={13} amplitudeX={7} durationY={3800} durationX={4600} />
      <FloatingIcon icon={Headphones} size={13} color={L.textMuted} top={140} left={containerW - 60} delay={400} amplitudeY={11} amplitudeX={6} durationY={4200} durationX={5000} />
      <FloatingIcon icon={RecordVinyl} size={13} color={L.glowPurple} top={15} left={30} delay={800} amplitudeY={14} amplitudeX={8} durationY={4000} durationX={5200} />
      <FloatingIcon icon={Drum} size={12} color={L.textDim} top={145} left={20} delay={300} amplitudeY={10} amplitudeX={5} durationY={4400} durationX={4800} />
    </View>
  );
}

// ==========================================================
// Visual: Host (feature highlights)
// ==========================================================
function HostFeatureRow({ icon: Icon, text, iconColor }: {
  icon: React.FC<{ size?: number; color?: string }>;
  text: string;
  iconColor: string;
}) {
  return (
    <View style={styles.hostFeatureRow}>
      <View style={[styles.hostFeatureIcon, { backgroundColor: `${iconColor}20` }]}>
        <Icon size={14} color={iconColor} />
      </View>
      <Text style={styles.hostFeatureText}>{text}</Text>
    </View>
  );
}

function VisualHost() {
  return (
    <View style={styles.visualContainer}>
      <View style={styles.hostFeaturesCard}>
        <HostFeatureRow icon={CalendarPlus} text="Gérez vos créneaux" iconColor={L.glowPurple} />
        <HostFeatureRow icon={Euro} text="85% de revenus" iconColor={L.glowRed} />
        <HostFeatureRow icon={QrCode} text="Vérification QR code" iconColor="#22C55E" />
        <HostFeatureRow icon={Bell} text="Notifications en direct" iconColor="#3B82F6" />
      </View>
    </View>
  );
}

// ==========================================================
// Visual: CTA (Logo + feature highlights)
// ==========================================================
function VisualCTA() {
  const logoScale = useSharedValue(0.85);

  useEffect(() => {
    logoScale.value = withSpring(1, { damping: 14, stiffness: 80 });
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
  }));

  const glowSize = SCREEN_WIDTH * 1.6;

  return (
    <View style={styles.visualContainer}>
      {/* Large static glow behind the logo */}
      <View style={[styles.logoGlowWrap, { width: glowSize, height: glowSize }]} pointerEvents="none">
        <Svg width={glowSize} height={glowSize}>
          <Defs>
            <RadialGradient id="logo-glow-p" cx="25%" cy="30%" rx="45%" ry="45%">
              <Stop offset="0%" stopColor={L.glowPurple} stopOpacity="0.65" />
              <Stop offset="50%" stopColor={L.glowPurple} stopOpacity="0.2" />
              <Stop offset="100%" stopColor={L.glowPurple} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="logo-glow-r" cx="75%" cy="70%" rx="45%" ry="45%">
              <Stop offset="0%" stopColor={L.glowRed} stopOpacity="0.4" />
              <Stop offset="50%" stopColor={L.glowRed} stopOpacity="0.1" />
              <Stop offset="100%" stopColor={L.glowRed} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx={`${glowSize * 0.25}`} cy={`${glowSize * 0.3}`} rx={`${glowSize * 0.35}`} ry={`${glowSize * 0.3}`} fill="url(#logo-glow-p)" />
          <Ellipse cx={`${glowSize * 0.75}`} cy={`${glowSize * 0.7}`} rx={`${glowSize * 0.35}`} ry={`${glowSize * 0.3}`} fill="url(#logo-glow-r)" />
        </Svg>
      </View>
      <Animated.View style={logoStyle}>
        <Logo size={80} color="#FFFFFF" />
      </Animated.View>
      {/* App feature highlights */}
      <View style={styles.featureRow}>
        <View style={styles.featurePill}>
          <Search size={10} color={L.textMuted} />
          <Text style={styles.featurePillText}>Découvrir</Text>
        </View>
        <View style={[styles.featurePill, { marginLeft: 8 }]}>
          <CreditCard size={10} color={L.textMuted} />
          <Text style={styles.featurePillText}>Payer</Text>
        </View>
        <View style={[styles.featurePill, { marginLeft: 8 }]}>
          <CheckCircle size={10} color={L.textMuted} />
          <Text style={styles.featurePillText}>Créer</Text>
        </View>
      </View>
    </View>
  );
}

// ==========================================================
// Page Visual Router
// ==========================================================
function PageVisual({ type }: { type: typeof PAGES[number]['visual'] }) {
  switch (type) {
    case 'discover': return <VisualDiscover />;
    case 'booking': return <VisualBooking />;
    case 'studio': return <VisualStudio />;
    case 'host': return <VisualHost />;
    case 'cta': return <VisualCTA />;
  }
}

// ==========================================================
// Top Bar: Back arrow + segmented progress
// ==========================================================
function SegmentedProgress({ scrollX }: { scrollX: SharedValue<number> }) {
  return (
    <View style={styles.segmentsRow}>
      {PAGES.map((_, i) => (
        <ProgressSegment key={i} index={i} scrollX={scrollX} />
      ))}
    </View>
  );
}

function ProgressSegment({ index, scrollX }: { index: number; scrollX: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const currentPage = scrollX.value / SCREEN_WIDTH;
    // Fully filled if past this page, partially filled if on this page, empty if before
    if (currentPage >= index + 1) {
      return { flex: 1, opacity: 1, backgroundColor: L.glowRed };
    }
    if (currentPage > index) {
      const partial = currentPage - index;
      return { flex: 1, opacity: 0.4 + partial * 0.6, backgroundColor: L.glowRed };
    }
    return { flex: 1, opacity: 1, backgroundColor: L.textFaint };
  });

  return (
    <View style={[styles.segmentOuter, index > 0 && { marginLeft: 4 }]}>
      <Animated.View style={[styles.segmentFill, style]} />
    </View>
  );
}

// ==========================================================
// Social Proof Strip (different data per page)
// ==========================================================
const PAGE_PROOF: { value: string; label: string }[][] = [
  // Discover
  [{ value: '50+', label: 'Studios' }, { value: '12+', label: 'Villes' }, { value: '24/7', label: 'Disponible' }],
  // Book
  [{ value: '< 1min', label: 'Réserver' }, { value: '100%', label: 'Sécurisé' }, { value: '0€', label: 'Frais' }],
  // Create
  [{ value: '200+', label: 'Sessions' }, { value: '4.9/5', label: 'Note moy.' }, { value: '98%', label: 'Satisfaits' }],
  // Host
  [{ value: '85%', label: 'Revenus' }, { value: 'T+2j', label: 'Versement' }, { value: '0€', label: 'Commission' }],
];

function SocialProofStrip({ scrollX, index }: { scrollX: SharedValue<number>; index: number }) {
  const inputRange = [
    (index - 1) * SCREEN_WIDTH,
    index * SCREEN_WIDTH,
    (index + 1) * SCREEN_WIDTH,
  ];

  const animStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scrollX.value, inputRange, [0, 1, 0], Extrapolation.CLAMP);
    return { opacity };
  });

  const items = PAGE_PROOF[index] || PAGE_PROOF[0];

  return (
    <Animated.View style={[styles.socialProofStrip, animStyle]}>
      {items.map((item, i) => (
        <View key={item.label} style={[styles.socialProofItem, i > 0 && { marginLeft: 20 }]}>
          <Text style={styles.socialProofValue}>{item.value}</Text>
          <Text style={styles.socialProofLabel}>{item.label}</Text>
        </View>
      ))}
    </Animated.View>
  );
}

// ==========================================================
// Animated Page Text (crossfades headline+body per page in bottom area)
// ==========================================================
function AnimatedPageText({ scrollX, index }: { scrollX: SharedValue<number>; index: number }) {
  const inputRange = [
    (index - 1) * SCREEN_WIDTH,
    index * SCREEN_WIDTH,
    (index + 1) * SCREEN_WIDTH,
  ];

  const animStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scrollX.value, inputRange, [0, 1, 0], Extrapolation.CLAMP);
    const translateY = interpolate(scrollX.value, inputRange, [12, 0, -12], Extrapolation.CLAMP);
    return { opacity, transform: [{ translateY }] };
  });

  return (
    <Animated.View style={[styles.pageTextOverlay, animStyle]}>
      <Text style={styles.headline}>{PAGES[index].headline}</Text>
      <Text style={styles.body}>{PAGES[index].body}</Text>
    </Animated.View>
  );
}

// ==========================================================
// Single Onboarding Page
// ==========================================================
function OnboardingPage({
  page, index, scrollX,
}: {
  page: typeof PAGES[number]; index: number; scrollX: SharedValue<number>;
}) {
  const inputRange = [
    (index - 1) * SCREEN_WIDTH,
    index * SCREEN_WIDTH,
    (index + 1) * SCREEN_WIDTH,
  ];

  const contentStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scrollX.value, inputRange, [0, 1, 0], Extrapolation.CLAMP);
    const translateY = interpolate(scrollX.value, inputRange, [25, 0, -25], Extrapolation.CLAMP);
    return { opacity, transform: [{ translateY }] };
  });

  const visualStyle = useAnimatedStyle(() => {
    const scale = interpolate(scrollX.value, inputRange, [0.85, 1, 0.85], Extrapolation.CLAMP);
    const translateX = interpolate(scrollX.value, inputRange, [40, 0, -40], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0, 1, 0], Extrapolation.CLAMP);
    return { transform: [{ scale }, { translateX }], opacity };
  });

  return (
    <View style={styles.page}>
      <View style={styles.pageTopContent}>
        {/* Tag */}
        <Animated.View style={[styles.tagWrap, contentStyle]}>
          <GlassPill icon={page.tagIcon} text={page.tagText} />
        </Animated.View>

        {/* Visual */}
        <Animated.View style={[styles.visualWrap, visualStyle]}>
          <PageVisual type={page.visual} />
        </Animated.View>
      </View>
    </View>
  );
}

// ==========================================================
// Main Onboarding Screen
// ==========================================================
const AUTO_ADVANCE_DELAY = 5000; // 5s idle → auto-advance

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollX = useSharedValue(0);
  const scrollViewRef = useRef<Animated.ScrollView>(null);
  const lastPageRef = useRef(0);
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userInteracted = useRef(false);

  const scrollToPage = useCallback((page: number) => {
    scrollViewRef.current?.scrollTo({ x: page * SCREEN_WIDTH, animated: true });
  }, []);

  // --- Auto-advance logic ---
  const resetAutoAdvance = useCallback(() => {
    if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
    const currentPage = Math.round(scrollX.value / SCREEN_WIDTH);
    if (currentPage < PAGE_COUNT - 1) {
      autoAdvanceTimer.current = setTimeout(() => {
        const page = Math.round(scrollX.value / SCREEN_WIDTH);
        if (page < PAGE_COUNT - 1) {
          scrollToPage(page + 1);
          // Continue auto-advancing after next page settles
          setTimeout(resetAutoAdvance, 600);
        }
      }, AUTO_ADVANCE_DELAY);
    }
  }, [scrollToPage, scrollX]);

  useEffect(() => {
    resetAutoAdvance();
    return () => {
      if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
    };
  }, [resetAutoAdvance]);

  // --- Haptic feedback on page change ---
  const triggerHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
    onBeginDrag: () => {
      // User touched — pause auto-advance
    },
  });

  // Track page changes for haptics
  useEffect(() => {
    const interval = setInterval(() => {
      const currentPage = Math.round(scrollX.value / SCREEN_WIDTH);
      if (currentPage !== lastPageRef.current) {
        lastPageRef.current = currentPage;
        triggerHaptic();
        // Reset auto-advance on any page change
        userInteracted.current = true;
        resetAutoAdvance();
      }
    }, 100);
    return () => clearInterval(interval);
  }, [scrollX, triggerHaptic, resetAutoAdvance]);

  // --- Skip button visibility (pages 0-3, fades out on last page) ---
  const skipStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollX.value,
      [(PAGE_COUNT - 2) * SCREEN_WIDTH, (PAGE_COUNT - 1) * SCREEN_WIDTH],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return { opacity, pointerEvents: opacity < 0.1 ? 'none' : 'auto' } as any;
  });

  // Back arrow visibility + width collapse (hidden on first page)
  const backStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      scrollX.value,
      [0, SCREEN_WIDTH * 0.5],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      opacity: progress,
      width: interpolate(progress, [0, 1], [0, 36]),
      height: 36,
      marginRight: interpolate(progress, [0, 1], [0, 12]),
      overflow: 'hidden' as const,
      pointerEvents: progress < 0.1 ? 'none' : 'auto',
    } as any;
  });

  // CTA area visibility (only last page)
  const ctaStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollX.value,
      [(PAGE_COUNT - 2) * SCREEN_WIDTH, (PAGE_COUNT - 1) * SCREEN_WIDTH],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      scrollX.value,
      [(PAGE_COUNT - 2) * SCREEN_WIDTH, (PAGE_COUNT - 1) * SCREEN_WIDTH],
      [30, 0],
      Extrapolation.CLAMP,
    );
    return { opacity, transform: [{ translateY }] };
  });

  // "Continue" button for pages 0-3
  const continueStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollX.value,
      [(PAGE_COUNT - 2) * SCREEN_WIDTH, (PAGE_COUNT - 1) * SCREEN_WIDTH],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return { opacity, pointerEvents: opacity < 0.1 ? 'none' : 'auto' } as any;
  });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <GlowBackground />

      {/* Top bar: back arrow + segmented progress + skip */}
      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        <Animated.View style={backStyle}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              const currentPage = Math.round(scrollX.value / SCREEN_WIDTH);
              if (currentPage > 0) {
                scrollToPage(currentPage - 1);
                resetAutoAdvance();
              }
            }}
            activeOpacity={0.7}
          >
            <ChevronLeft size={14} color={L.text} />
          </TouchableOpacity>
        </Animated.View>
        <SegmentedProgress scrollX={scrollX} />
        <Animated.View style={[styles.skipWrap, skipStyle]}>
          <TouchableOpacity
            onPress={() => {
              if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
              scrollToPage(PAGE_COUNT - 1);
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.skipText}>Passer</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Swipe hint on first page */}
      <View style={[styles.swipeHintContainer, { top: SCREEN_HEIGHT * 0.52 }]} pointerEvents="none">
        <SwipeHint scrollX={scrollX} />
      </View>

      {/* Pages */}
      <Animated.ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        bounces={false}
        style={StyleSheet.absoluteFill}
        onScrollBeginDrag={() => {
          userInteracted.current = true;
          resetAutoAdvance();
        }}
      >
        {PAGES.map((page, index) => (
          <OnboardingPage key={index} page={page} index={index} scrollX={scrollX} />
        ))}
      </Animated.ScrollView>

      {/* Bottom fixed area — text + stats + button */}
      <View style={styles.bottomArea} pointerEvents="box-none">
        {/* Headline + body text (crossfades per page, all 5 pages) */}
        <View style={styles.textOverlapWrap} pointerEvents="none">
          {PAGES.map((_, i) => (
            <AnimatedPageText key={i} scrollX={scrollX} index={i} />
          ))}
        </View>

        {/* Social proof strip (visible pages 0-3, crossfades per page) */}
        <Animated.View style={[styles.socialProofWrap, continueStyle]} pointerEvents="none">
          {PAGE_PROOF.map((_, pageIdx) => (
            <SocialProofStrip key={pageIdx} scrollX={scrollX} index={pageIdx} />
          ))}
        </Animated.View>

        {/* Buttons area — both overlap in the same space */}
        <View style={styles.buttonsArea}>
          {/* Continue button (pages 0-3) */}
          <Animated.View style={[styles.continueWrap, continueStyle]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.continueButton}
              onPress={() => {
                const currentPage = Math.round(scrollX.value / SCREEN_WIDTH);
                if (currentPage < PAGE_COUNT - 1) {
                  scrollToPage(currentPage + 1);
                  resetAutoAdvance();
                }
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.continueText}>Continuer</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* CTA area (last page only) */}
          <Animated.View style={[styles.ctaArea, ctaStyle]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.ctaButton}
              onPress={() => router.push('/(auth)/login')}
              activeOpacity={0.85}
            >
              <Text style={styles.ctaButtonText}>Commencer</Text>
            </TouchableOpacity>

            <View style={styles.signUpRow}>
              <Text style={styles.signUpLabel}>Pas encore de compte ? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                <Text style={styles.signUpLink}>S'inscrire</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => router.push('/(tabs)/discover')}
              activeOpacity={0.7}
              style={[styles.guestWrap, { paddingBottom: insets.bottom || 6 }]}
            >
              <Text style={styles.guestText}>Explorer sans compte</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

// ==========================================================
// Styles
// ==========================================================
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: L.bg,
  },

  // --- Top bar ---
  topBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: L.borderHover,
    backgroundColor: L.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipWrap: {
    marginLeft: 12,
  },
  skipText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: L.textMuted,
  },
  segmentsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  segmentOuter: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: L.textFaint,
    overflow: 'hidden',
  },
  segmentFill: {
    height: '100%',
    borderRadius: 2,
  },

  // --- Swipe hint ---
  swipeHintContainer: {
    position: 'absolute',
    right: 24,
    zIndex: 15,
  },
  swipeHint: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // --- Page layout ---
  page: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingTop: SCREEN_HEIGHT * 0.08,
    paddingBottom: SCREEN_HEIGHT * 0.42, // reserve space for bottom area (text + stats + button)
  },
  pageTopContent: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  tagWrap: {
    marginBottom: 40,
  },
  visualWrap: {
    height: SCREEN_HEIGHT * 0.25,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // --- Glass Pill ---
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: L.borderHover,
    backgroundColor: L.surfaceRaised,
  },
  glassPillText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: L.textMuted,
    marginLeft: 8,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },

  // --- Typography ---
  headline: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 30,
    color: L.text,
    textAlign: 'center',
    lineHeight: 38,
    marginBottom: 14,
  },
  body: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 15,
    color: L.textMuted,
    textAlign: 'center',
    lineHeight: 23,
    paddingHorizontal: 8,
  },

  // --- Visual container ---
  visualContainer: {
    width: SCREEN_WIDTH * 0.7,
    height: SCREEN_HEIGHT * 0.25,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  // --- Floating icon ---
  floatingIconWrap: {
    position: 'absolute',
  },
  floatingIconGlass: {
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: L.border,
    backgroundColor: L.surfaceRaised,
  },

  // --- Center icon ---
  centerIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerGlowWrap: {
    position: 'absolute',
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: L.borderHover,
    backgroundColor: L.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // --- Booking steps (no left borders) ---
  stepsWrap: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: L.border,
    backgroundColor: L.cardBg,
    width: SCREEN_WIDTH * 0.55,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  stepIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 14,
  },
  stepNum: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: L.textDim,
    marginRight: 10,
  },
  stepLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: L.textMuted,
  },

  // --- Host features ---
  hostFeaturesCard: {
    width: SCREEN_WIDTH * 0.65,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: L.border,
    backgroundColor: L.cardBg,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  hostFeatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  hostFeatureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostFeatureText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: L.text,
    marginLeft: 14,
  },

  // --- CTA page logo ---
  logoGlowWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // --- Feature pills (CTA page) ---
  featureRow: {
    flexDirection: 'row',
    marginTop: 24,
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: L.border,
    backgroundColor: L.surfaceRaised,
  },
  featurePillText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 11,
    color: L.textMuted,
    marginLeft: 6,
  },

  // --- Bottom fixed area ---
  bottomArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 60,
    alignItems: 'center',
  },

  // --- Buttons area (overlap container) ---
  buttonsArea: {
    width: '100%',
    height: 52,
    marginTop: 30,
    position: 'relative',
  },

  // --- Continue button (pages 1-4) ---
  continueWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  continueButton: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: L.borderHover,
    backgroundColor: L.surfaceRaised,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: L.text,
  },

  // --- CTA area (last page) ---
  ctaArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  ctaButton: {
    width: '100%',
    height: 56,
    borderRadius: 999,
    backgroundColor: L.glowRed,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#FB350E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  ctaButtonText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  signUpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 12,
  },
  signUpLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: L.textMuted,
  },
  signUpLink: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: L.glowRed,
  },
  guestWrap: {
    marginTop: 8,
    alignItems: 'center',
  },
  guestText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: L.textMuted,
    textDecorationLine: 'underline',
  },

  // --- Text overlap container (headline + body crossfade per page) ---
  textOverlapWrap: {
    width: '100%',
    height: 140,
    position: 'relative',
    marginBottom: 8,
  },
  pageTextOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 4,
  },

  // --- Social proof wrap (overlap container so strips crossfade) ---
  socialProofWrap: {
    width: '100%',
    height: 70,
    marginBottom: 8,
    position: 'relative',
  },

  // --- Social proof strip ---
  socialProofStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: L.border,
    backgroundColor: L.surfaceRaised,
  },
  socialProofItem: {
    alignItems: 'center',
  },
  socialProofValue: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: L.text,
    lineHeight: 26,
  },
  socialProofLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 11,
    color: L.textDim,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
