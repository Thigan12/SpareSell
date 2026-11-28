import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brandNavy: '#08264B',
        brandNavyDark: '#061C38',
        racingRed: '#EF1717',
        racingRedHover: '#D61212',
        lightBlue: '#E6F0FF',
        lightBlueBorder: '#BFDBFE',
        secGrey: '#6B7280',
        slateBorder: '#E5E7EB',
      },
      fontFamily: {
        heading: ['Montserrat', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        pill: '9999px',
        card: '16px',
      },
    },
  },
  plugins: [],
};

export default config;
