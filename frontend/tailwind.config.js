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
        display: ['var(--font-display)', 'var(--font-sans)', 'sans-serif'],
        sans: ['var(--font-sans)', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        background: '#08243a',
        card: '#0f334f',
        border: '#dfddd6',
        primary: {
          50: '#fff1ef',
          100: '#ffd9d4',
          500: '#e53b27',
          600: '#c82e1c',
          700: '#a62314',
        },
        accent: {
          navy: '#0a3d62',
          cyan: '#7dd3fc',
          ochre: '#b8861b',
        },
      },
    },
  },
  plugins: [],
};
