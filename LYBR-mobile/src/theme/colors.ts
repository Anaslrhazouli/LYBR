export const colors = {
  // Primary palette
  primary: '#29235C',
  accent: '#FB350E',
  dark: '#29235C',
  light: '#F2F4F5',

  // Semantic colors
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  // Neutrals
  ink: '#29235C',
  muted: '#6B7280',
  subtle: '#9CA3AF',
  border: '#E5E7EB',
  surface: '#FFFFFF',
  background: '#F9FAFB',

  // Transparent variants
  primaryAlpha: {
    10: 'rgba(41, 35, 92, 0.1)',
    20: 'rgba(41, 35, 92, 0.2)',
  },
  accentAlpha: {
    10: 'rgba(251, 53, 14, 0.1)',
    20: 'rgba(251, 53, 14, 0.2)',
  },
  darkAlpha: {
    5: 'rgba(41, 35, 92, 0.05)',
    10: 'rgba(41, 35, 92, 0.1)',
  },
} as const;

export type ColorName = keyof typeof colors;
