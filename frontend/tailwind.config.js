/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        moss: '#2C3424',
        cypress: '#4C5B3E',
        olive: '#768064',
        cedar: '#9B9581',
        aloe: '#DADED8',
      },
    },
  },
  plugins: [],
};
