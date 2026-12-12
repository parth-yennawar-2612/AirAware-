/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        skybg: 'var(--bg-page)',
        surface: 'var(--bg-surface)',
        ink: 'var(--text-main)',
        muted: 'var(--text-muted)',
        subcard: 'var(--bg-subcard)',
        subtle: 'var(--border-subtle)',
        mint: '#3EF2B5',
        skyaccent: '#4CC9F0',
        coral: '#FF7A66',
        aqi: {
          good: '#2DD4A0',
          satisfactory: '#A3E635',
          moderate: '#FACC15',
          poor: '#FB923C',
          verypoor: '#F43F5E',
          severe: '#9F1239',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        sans: ['Inter', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
