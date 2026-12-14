/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#d71920', dark: '#b01218', soft: '#fdecec' },
        navy: '#17205e',
        ink: '#171717'
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Noto Serif Devanagari', 'Georgia', 'serif']
      },
      screens: { '3xl': '1920px' }
    },
  },
  plugins: [],
}
