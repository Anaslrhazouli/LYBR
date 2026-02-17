import { Redirect } from 'expo-router';
import { useAuthStore } from '../src/stores/authStore';

export default function Index() {
  const { status } = useAuthStore();

  // Redirect based on auth status
  if (status === 'authenticated') {
    return <Redirect href="/(tabs)/discover" />;
  }

  return <Redirect href="/(auth)/onboarding" />;
}
