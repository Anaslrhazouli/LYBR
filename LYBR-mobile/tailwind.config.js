/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#29235C',
        accent: '#FB350E',
        dark: '#29235C',
        light: '#F2F4F5',
        ink: '#29235C',
        muted: '#6B7280',
        subtle: '#9CA3AF',
        surface: '#FFFFFF',
        background: '#F9FAFB',
        border: '#E5E7EB',
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
        info: '#3B82F6',
      },
      fontFamily: {
        sans: ['Satoshi'],
        'sans-medium': ['Satoshi-Medium'],
        'sans-bold': ['Satoshi-Bold'],
        display: ['KaushanScript'],
      },
    },
  },
  plugins: [],
};
