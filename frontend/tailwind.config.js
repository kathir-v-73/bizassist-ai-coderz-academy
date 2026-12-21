/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        indigoNight: {
          DEFAULT: '#151A33',
          deep: '#0E1226',
          kpiStart: '#1B2142',
          kpiEnd: '#2A1F52',
        },
        amethyst: {
          DEFAULT: '#5B45C8',
          hover: '#4A36AD',
          soft: '#EEEBFA',
        },
        champagne: {
          DEFAULT: '#D4AF5A',
          light: '#F3E3B0',
          deep: '#8A6A12',
        },
        ivory: '#FBF8F3',
        surface: '#FFFFFF',
        borderWarm: '#E8E1D5',
        ink: {
          DEFAULT: '#1F1B2E',
          muted: '#6B6578',
        },
        emeraldStatus: '#138A5B',
        amberStatus: '#D98E04',
        rubyStatus: '#C2334D',
        sapphireStatus: '#2F6FDE',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', '"Noto Sans Tamil"', 'sans-serif'],
        serif: ['"Fraunces"', '"Playfair Display"', '"Noto Sans Tamil"', 'serif'],
      },
      borderRadius: {
        card: '16px',
      },
      boxShadow: {
        card: '0 4px 20px rgba(21, 26, 51, 0.05)',
        cardHover: '0 10px 28px rgba(21, 26, 51, 0.09)',
      },
    },
  },
  plugins: [],
};
