/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        messenger: {
          blue: '#0084ff',
          dark: '#1c1e21',
          sidebar: '#f0f2f5',
          sidebarDark: '#242526',
          bubble: '#e4e6eb',
          bubbleDark: '#3e4042',
          text: '#050505',
          textDark: '#e4e6eb',
        }
      },
      animation: {
        'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-slow': 'bounce 1.5s infinite',
      }
    },
  },
  plugins: [],
}
