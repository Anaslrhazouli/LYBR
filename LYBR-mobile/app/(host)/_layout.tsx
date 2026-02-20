import { Tabs, Redirect } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useAuthStore } from '../../src/stores/authStore';
import { colors } from '../../src/theme';
import { HostTabBar } from '../../src/components/navigation/HostTabBar';

export default function HostLayout() {
  const { status, user } = useAuthStore();

  if (status !== 'authenticated') {
    return <Redirect href="/(auth)/login" />;
  }

  if (user?.role !== 'host') {
    return <Redirect href="/(tabs)/discover" />;
  }

  return (
    <View style={styles.container}>
      <Tabs
        tabBar={(props) => <HostTabBar {...props} />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen name="my-studios" />
        <Tabs.Screen name="add-slots" />
        <Tabs.Screen name="bookings" />
        <Tabs.Screen name="notifications" />
        <Tabs.Screen name="profile" />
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
