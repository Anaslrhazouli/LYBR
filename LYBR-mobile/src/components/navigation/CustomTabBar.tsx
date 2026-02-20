import { useEffect } from 'react';
import { View, Pressable, StyleSheet, Text, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../theme';
import { useUIStore } from '../../stores/uiStore';
import {
  TabDiscover, TabDiscoverOutline,
  TabBookings, TabBookingsOutline,
  TabNotifications, TabNotificationsOutline,
  TabProfile, TabProfileOutline
} from '../icons';

const TAB_CONFIG = {
  discover: { active: TabDiscover, inactive: TabDiscoverOutline, label: 'Accueil' },
  bookings: { active: TabBookings, inactive: TabBookingsOutline, label: 'Réservations' },
  notifications: { active: TabNotifications, inactive: TabNotificationsOutline, label: 'Notifications' },
  profile: { active: TabProfile, inactive: TabProfileOutline, label: 'Profil' },
};

interface TabItemProps {
  routeName: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

function TabItem({ routeName, isFocused, onPress, onLongPress }: TabItemProps) {
  const config = TAB_CONFIG[routeName as keyof typeof TAB_CONFIG];
  const Icon = isFocused ? config.active : config.inactive;

  const animatedIconStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: withSpring(isFocused ? 1.1 : 1, {
            damping: 15,
            stiffness: 300,
            mass: 0.5,
          }),
        },
      ],
    };
  }, [isFocused]);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tabButton}
      android_ripple={{ color: colors.primaryAlpha[10], borderless: true, radius: 40 }}
    >
      <View style={styles.tabContent}>
        <Animated.View style={animatedIconStyle}>
          {Icon && (
            <Icon
              size={24}
              color={isFocused ? colors.primary : colors.muted}
            />
          )}
        </Animated.View>
        <Text style={[
          styles.label,
          { color: isFocused ? colors.primary : colors.muted }
        ]}>
          {config.label}
        </Text>
      </View>
    </Pressable>
  );
}

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  // Pre-emptive hide from store (set BEFORE navigation for instant response)
  const tabBarHidden = useUIStore((s) => s.tabBarHidden);

  // Fallback: detect from navigation state (for deep links, etc.)
  const focusedRoute = state.routes[state.index];
  const shouldHideFromNav = (() => {
    if (focusedRoute?.name === 'discover') {
      const nestedState = focusedRoute.state;
      if (nestedState) {
        const nestedRoute = nestedState.routes?.[nestedState.index ?? 0];
        if (nestedRoute?.name === 'map' || nestedRoute?.name === '[studioId]') {
          return true;
        }
      }
    }
    // Hide tab bar on booking detail pages
    if (focusedRoute?.name === 'bookings') {
      const nestedState = focusedRoute.state;
      if (nestedState) {
        const nestedRoute = nestedState.routes?.[nestedState.index ?? 0];
        if (nestedRoute?.name === '[bookingId]') {
          return true;
        }
      }
    }
    return false;
  })();

  const shouldHide = tabBarHidden || shouldHideFromNav;

  // Animated show/hide — tab bar is absolute so no layout shift
  const progress = useSharedValue(shouldHide ? 0 : 1);

  useEffect(() => {
    if (shouldHide) {
      progress.value = 0; // Instant hide
    } else {
      progress.value = withTiming(1, { duration: 250 }); // Smooth show on return
    }
  }, [shouldHide]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * 100 }],
    opacity: progress.value,
  }));

  const paddingBottom = Math.max(insets.bottom, 12);

  return (
    <Animated.View
      style={[
        styles.container,
        { paddingBottom },
        animatedStyle,
      ]}
      pointerEvents={shouldHide ? 'none' : 'auto'}
    >
      <View style={styles.tabBar}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabItem
              key={route.key}
              routeName={route.name}
              isFocused={isFocused}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    ...Platform.select({
      ios: {
        shadowColor: colors.dark,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontSize: 10,
    fontFamily: 'Satoshi-Medium',
    letterSpacing: 0.2,
  },
});
