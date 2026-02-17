import { View, Pressable, StyleSheet, Text, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../theme';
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
            stiffness: 300, // Snappier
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

  // Hide tab bar when map screen is active inside discover tab
  const focusedRoute = state.routes[state.index];
  if (focusedRoute?.name === 'discover') {
    const nestedState = focusedRoute.state;
    if (nestedState) {
      const nestedRoute = nestedState.routes?.[nestedState.index ?? 0];
      if (nestedRoute?.name === 'map') {
        return null;
      }
    }
  }

  return (
    <View style={[
      styles.container,
      { paddingBottom: Math.max(insets.bottom, 12) }
    ]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    // Shadow for elevation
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
