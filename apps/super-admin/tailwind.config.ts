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
        brandNavyLight: '#0E3A70',
        racingRed: '#EF1717',
        racingRedHover: '#D61212',
        racingRedLight: '#FEE2E2',
        brandWhite: '#FFFFFF',
        slateCanvas: '#F8FAFC',
        slateBorder: '#E2E8F0',
        slateText: '#0F172A',
        slateMuted: '#64748B',
        emeraldSuccess: '#10B981',
        amberWarning: '#F59E0B',
      },
      fontFamily: {
        heading: ['Montserrat', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        pill: '9999px',
        card: '16px',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)',
        alert: '0 4px 6px -1px rgba(239, 23, 23, 0.1), 0 2px 4px -2px rgba(239, 23, 23, 0.1)',
      },
    },
  },
  plugins: [],
};

export default config;
