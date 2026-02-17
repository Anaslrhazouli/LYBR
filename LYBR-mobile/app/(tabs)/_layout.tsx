import { Tabs, Redirect } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useAuthStore } from '../../src/stores/authStore';
import { colors } from '../../src/theme';
import { CustomTabBar } from '../../src/components/navigation/CustomTabBar';

export default function TabsLayout() {
  const { status } = useAuthStore();

  // Redirect to auth if not authenticated
  if (status !== 'authenticated') {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View style={styles.container}>
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen name="discover" />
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
