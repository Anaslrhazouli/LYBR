import {
  View,
  Text,
  ImageBackground,
  StyleSheet,
  Dimensions,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import Animated, {
  useAnimatedStyle,
  withTiming,
  useSharedValue,
  Easing,
} from 'react-native-reanimated';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
void SCREEN_HEIGHT;

const ACCENT_COLOR = '#29335C';
const NAVY_DARK = '#0D1B2A';

const pages = [
  {
    image: 'https://images.squarespace-cdn.com/content/v1/67cebcc3df9e991140fd9d47/37c55711-6384-41ee-9690-be902c6c998c/ORW09506.jpg',
    headline: 'Trouvez le studio idéal,\nsans effort',
    subheadline: 'Que ce soit pour enregistrer, mixer ou créer, Lybr vous connecte aux meilleurs espaces autour de vous.',
    buttonText: 'Continuer',
  },
  {
    image: 'https://cdn.pixabay.com/photo/2015/02/19/20/27/microphone-642670_1280.jpg',
    headline: 'Des espaces inspirants, à\nportée de main',
    subheadline: 'Des home studios chaleureux aux studios pros — explorez, comparez et réservez en quelques clics.',
    buttonText: 'Continuer',
  },
  {
    image: 'https://cdn.displate.com/artwork/857x1200/2025-01-11/02465640-8b6f-43ed-a863-a9c5c8359cbd.jpg',
    headline: 'Réservez en confiance,\njouez en liberté',
    subheadline: 'Rejoignez une communauté de créateurs et découvrez des espaces pensés pour votre musique.',
    buttonText: 'Commencer',
    showSignUp: true,
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [currentPage, setCurrentPage] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const imageOpacity0 = useSharedValue(1);
  const imageOpacity1 = useSharedValue(0);
  const imageOpacity2 = useSharedValue(0);

  const textTranslateX = useSharedValue(0);
  const textOpacity = useSharedValue(1);

  const imageOpacities = [imageOpacity0, imageOpacity1, imageOpacity2];

  const goToPage = (newPage: number) => {
    if (isAnimating || newPage === currentPage || newPage < 0 || newPage >= pages.length) return;

    setIsAnimating(true);
    const direction = newPage > currentPage ? 1 : -1;

    // Fade out current text and slide out
    textOpacity.value = withTiming(0, { duration: 200 });
    textTranslateX.value = withTiming(-direction * 50, { duration: 200 });

    // Fade images
    imageOpacities[currentPage].value = withTiming(0, { duration: 400, easing: Easing.inOut(Easing.ease) });
    imageOpacities[newPage].value = withTiming(1, { duration: 400, easing: Easing.inOut(Easing.ease) });

    // After fade out, update page and fade in new text
    setTimeout(() => {
      setCurrentPage(newPage);
      textTranslateX.value = direction * 50;
      textOpacity.value = 0;

      setTimeout(() => {
        textTranslateX.value = withTiming(0, { duration: 250, easing: Easing.out(Easing.ease) });
        textOpacity.value = withTiming(1, { duration: 250 });
        setTimeout(() => {
          setIsAnimating(false);
        }, 250);
      }, 50);
    }, 200);
  };

  const handleButtonPress = () => {
    if (currentPage < pages.length - 1) {
      goToPage(currentPage + 1);
    } else {
      router.push('/(auth)/login');
    }
  };

  const imageStyle0 = useAnimatedStyle(() => ({
    opacity: imageOpacity0.value,
  }));

  const imageStyle1 = useAnimatedStyle(() => ({
    opacity: imageOpacity1.value,
  }));

  const imageStyle2 = useAnimatedStyle(() => ({
    opacity: imageOpacity2.value,
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateX: textTranslateX.value }],
  }));

  const page = pages[currentPage];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Background Images - Stacked */}
      <View style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, imageStyle0]}>
          <ImageBackground
            source={{ uri: pages[0].image }}
            style={styles.backgroundImage}
            resizeMode="cover"
          />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, imageStyle1]}>
          <ImageBackground
            source={{ uri: pages[1].image }}
            style={styles.backgroundImage}
            resizeMode="cover"
          />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, imageStyle2]}>
          <ImageBackground
            source={{ uri: pages[2].image }}
            style={styles.backgroundImage}
            resizeMode="cover"
          />
        </Animated.View>
      </View>

      {/* Gradient Overlay */}
      <LinearGradient
        colors={['transparent', 'rgba(13,27,42,0.7)', 'rgba(13,27,42,0.95)']}
        locations={[0, 0.5, 0.75]}
        style={styles.overlay}
      >
        <View style={{ flex: 1 }} />

        <View style={[styles.bottomContent, { paddingBottom: insets.bottom + 24 }]}>
          {/* Animated Text */}
          <Animated.View style={[styles.textContainer, textAnimatedStyle]}>
            <Text style={styles.headline}>{page.headline}</Text>
            <Text style={styles.subheadline}>{page.subheadline}</Text>
          </Animated.View>

          {/* Fixed Dots */}
          <View style={styles.dotsContainer}>
            {pages.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  currentPage === index ? styles.dotActive : styles.dotInactive,
                ]}
              />
            ))}
          </View>

          {/* Buttons */}
          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleButtonPress}
              activeOpacity={0.8}
              disabled={isAnimating}
            >
              <Text style={styles.primaryButtonText}>{page.buttonText}</Text>
            </TouchableOpacity>

            {page.showSignUp && (
              <View style={styles.signUpContainer}>
                <Text style={styles.signUpText}>Vous n'avez pas de compte ? </Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                  <Text style={styles.signUpLink}>S'inscrire</Text>
                </TouchableOpacity>
              </View>
            )}

            {page.showSignUp && (
              <TouchableOpacity
                style={styles.guestButton}
                onPress={() => router.push('/(tabs)/discover')}
                activeOpacity={0.7}
              >
                <Text style={styles.guestButtonText}>Explorer sans compte</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NAVY_DARK,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  bottomContent: {
    paddingHorizontal: 24,
  },
  textContainer: {
    marginBottom: 24,
  },
  headline: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 28,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 36,
    marginBottom: 12,
  },
  subheadline: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 24,
    backgroundColor: ACCENT_COLOR,
  },
  dotInactive: {
    width: 8,
    backgroundColor: 'rgba(41, 51, 92, 0.4)',
  },
  buttonsContainer: {
    width: '100%',
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: ACCENT_COLOR,
    borderRadius: 12,
    height: 52,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  signUpText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  signUpLink: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: ACCENT_COLOR,
  },
  guestButton: {
    marginTop: 12,
    alignItems: 'center',
  },
  guestButtonText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    textDecorationLine: 'underline',
  },
});
