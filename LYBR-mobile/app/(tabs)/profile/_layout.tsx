import { Stack } from 'expo-router';
import { colors } from '../../../src/theme';

export default function ProfileLayout() {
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
        name="edit"
        options={{
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen
        name="lists"
        options={{
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen
        name="list-detail"
        options={{
          animation: 'slide_from_right',
        }}
      />
    </Stack>
  );
}
