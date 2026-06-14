/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0f1117',
        surface: '#1a1b23',
        'surface-hover': '#22232d',
        border: '#2a2b35',
        'text-primary': '#e4e5ea',
        'text-secondary': '#a4b0be',
        'text-muted': '#6b7280',
        green: '#00d26a',
        red: '#ff4757',
        blue: '#1e90ff',
        neutral: '#a4b0be',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'IBM Plex Mono', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
