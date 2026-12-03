/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        accent: {
          50: '#f2efff',
          100: '#e6e0ff',
          200: '#cfc4ff',
          300: '#b0a0ff',
          400: '#8f78ff',
          500: '#7c5cfc',
          600: '#6a45f0',
          700: '#5a35d4',
          800: '#4a2cab',
          900: '#3d2787',
        },
        surface: {
          light: '#ffffff',
          muted: '#f6f7fb',
          dark: '#14151c',
          'dark-muted': '#1b1d26',
        },
      },
      borderRadius: {
        card: '18px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16, 24, 40, 0.04), 0 8px 24px -12px rgba(16, 24, 40, 0.12)',
        'soft-lg': '0 2px 4px rgba(16, 24, 40, 0.04), 0 18px 40px -18px rgba(16, 24, 40, 0.22)',
        glow: '0 12px 32px -12px rgba(124, 92, 252, 0.55)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          from: { opacity: '0', transform: 'translateX(12px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.28s ease-out both',
        'slide-in': 'slide-in 0.24s ease-out both',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};