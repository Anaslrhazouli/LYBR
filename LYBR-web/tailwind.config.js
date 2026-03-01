/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: '#f9f4ef',
        'surface-raised': '#ffffff',
        ink: '#1c1917',
        muted: '#78716c',
        accent: '#c9fb00',
        peach: '#ffdab3',
        coral: '#ff6b4a',
        charcoal: '#292524',
        success: '#84cc16',
        warning: '#facc15',
        error: '#ef4444',
      },
      fontFamily: {
        sans: ['"Satoshi"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Poppins"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
}
