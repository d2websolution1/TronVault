/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        tron: {
          red: '#EF0027',
          dark: '#0B0F19',
          card: '#111827',
          border: '#1F2937',
          accent: '#FF0033'
        },
        usdt: {
          green: '#26A17B',
          light: '#2cd39e'
        }
      }
    },
  },
  plugins: [],
}
