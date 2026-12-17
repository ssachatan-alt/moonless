/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      opacity: Object.fromEntries(
        Array.from({ length: 101 }, (_, index) => [index, String(index / 100)]),
      ),
      colors: {
        space: '#05070F',
        ink: '#02030A',
        midnight: '#0B1026',
        lunar: '#D9E2F2',
        earth: '#397BFF',
        aurora: '#8B5CF6',
        cyan: '#67E8F9',
        fog: '#8B93A7',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Instrument Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      maxWidth: {
        '8xl': '96rem',
      },
      transitionTimingFunction: {
        cinematic: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      boxShadow: {
        lunar: '0 0 60px rgba(103, 232, 249, 0.16)',
        earth: '0 0 120px rgba(57, 123, 255, 0.22)',
      },
    },
  },
  plugins: [],
}
