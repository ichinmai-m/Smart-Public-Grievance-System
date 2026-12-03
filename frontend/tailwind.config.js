/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#030304', // True Void
          800: '#0F1115', // Dark Matter (Surface)
          700: '#1E293B', // Border/Hover
        },
        primary: {
          400: '#F7931A', // Bitcoin Orange (Accent Light)
          500: '#EA580C', // Burnt Orange (Accent Base)
          600: '#C2410C', // Deep Orange
        },
        accent: {
          gold: '#FFD600',
        },
        success: '#10B981',
        warning: '#F7931A',
        danger: '#EF4444',
      },
      fontFamily: {
        heading: ['"Space Grotesk"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
        sans: ['Inter', 'sans-serif'],
      },
      animation: {
        'float': 'float 8s ease-in-out infinite',
        'spin-slow': 'spin 10s linear infinite',
        'spin-slow-reverse': 'spin 15s linear infinite reverse',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        }
      }
    },
  },
  plugins: [],
}
