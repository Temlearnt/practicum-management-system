/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Inter', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['Inter', 'sans-serif'],
      },
      colors: {
        background: '#FFFFFF',
        surface: '#F2F4F5',
        navy: '#00385D',
        charcoal: '#211F20',
        border: '#D9E1E6',
        primary: {
          50: '#FDECEB',
          100: '#F9D0CD',
          500: '#EC3E33',
          600: '#C92F26',
          700: '#A8241C',
        },
        accent: {
          navy: '#00385D',
          red: '#EC3E33',
          redDark: '#C92F26',
        },
      },
    },
  },
  plugins: [],
};
