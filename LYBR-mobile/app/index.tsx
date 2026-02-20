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

  return <Redirect href="/(auth)/onboarding" />;
}
