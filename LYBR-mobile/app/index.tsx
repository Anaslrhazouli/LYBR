import { Redirect } from 'expo-router';
import { useAuthStore } from '../src/stores/authStore';

export default function Index() {
  const { status, user } = useAuthStore();

  if (status === 'authenticated') {
    if (user?.role === 'host') {
      return <Redirect href="/(host)/my-studios" />;
    }
    return <Redirect href="/(tabs)/discover" />;
  }

  // Guests go to onboarding first — the onboarding screen offers a
  // "Browse studios" button that leads to (tabs)/discover without login.
  return <Redirect href="/(auth)/onboarding" />;
}
