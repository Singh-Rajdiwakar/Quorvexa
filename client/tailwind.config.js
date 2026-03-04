/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        appbg: '#0F172A',
        card: '#1E293B',
        cardAlt: '#111827',
        primary: '#6366F1',
        accent: '#22D3EE',
        textMain: '#E2E8F0'
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(99,102,241,0.35), 0 0 24px rgba(99,102,241,0.25)',
        soft: '0 12px 30px rgba(2,6,23,0.45)'
      },
      keyframes: {
        bubbleIn: {
          '0%': { transform: 'translateY(6px) scale(0.98)', opacity: '0' },
          '100%': { transform: 'translateY(0) scale(1)', opacity: '1' }
        },
        fadeSlide: {
          '0%': { transform: 'translateX(12px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' }
        }
      },
      animation: {
        bubbleIn: 'bubbleIn 180ms ease-out',
        fadeSlide: 'fadeSlide 220ms ease-out'
      }
    }
  },
  plugins: []
};
