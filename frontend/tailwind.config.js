/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: {
          light: '#FAF7F2',
          card: '#FFFFFF',
          sub: '#F3EFE8',
          dark: '#0E171D',
          darkCard: '#132028',
          darkSub: '#182832',
        },
        maritime: {
          DEFAULT: '#16323F',
          deep: '#0F242E',
          teal: '#229A98',
          tealBright: '#2BB5B2',
        },
        coral: {
          DEFAULT: '#E85D4A',
          soft: '#FBD2CC',
        },
      },
    },
  },
  plugins: [],
};
