import { Tabs, Redirect } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useAuthStore } from '../../src/stores/authStore';
import { colors } from '../../src/theme';
import { CustomTabBar } from '../../src/components/navigation/CustomTabBar';

export default function TabsLayout() {
  const { status } = useAuthStore();
  const isGuest = status !== 'authenticated';

  return (
    <View style={styles.container}>
      <Tabs
        tabBar={(props) => {
          if (isGuest) {
            // Hide tab bar entirely for guests — they only see discover
            return null;
          }
          return <CustomTabBar {...props} />;
        }}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen name="discover" />
        <Tabs.Screen
          name="bookings"
          listeners={isGuest ? { tabPress: (e) => e.preventDefault() } : undefined}
          options={isGuest ? { href: null } : undefined}
        />
        <Tabs.Screen
          name="notifications"
          listeners={isGuest ? { tabPress: (e) => e.preventDefault() } : undefined}
          options={isGuest ? { href: null } : undefined}
        />
        <Tabs.Screen
          name="profile"
          listeners={isGuest ? { tabPress: (e) => e.preventDefault() } : undefined}
          options={isGuest ? { href: null } : undefined}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
