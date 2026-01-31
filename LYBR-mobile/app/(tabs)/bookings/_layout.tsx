import { Stack } from 'expo-router';
import { colors } from '../../../src/theme';

export default function BookingsLayout() {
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
        name="[bookingId]"
        options={{
          animation: 'slide_from_right',
        }}
      />
    </Stack>
  );
}
