import { Stack } from 'expo-router';
import { colors } from '../../../src/theme';

export default function DiscoverLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen 
        name="[studioId]" 
        options={{
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen 
        name="map" 
        options={{
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen 
        name="search" 
        options={{
          animation: 'slide_from_bottom',
        }}
      />
    </Stack>
  );
}
