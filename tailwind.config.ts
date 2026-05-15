import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        kakao: {
          yellow: '#FEE500',
          yellowDark: '#FACC15',
        },
      },
    },
  },
  plugins: [],
};

export default config;
