
/** @type {import('tailwindcss').Config} */

module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],

  darkMode: 'class',

  theme: {
    extend: {
      fontFamily: {
        railway: ['Railway', 'sans-serif'],
      },

      colors: {
        brand: {
          DEFAULT: '#EA6347',
          dark: '#D94E33',
          light: '#FCE8E2',
        },

        charcoal: {
          DEFAULT: '#17191F',
          surface: '#22252E',
        },
      },

      borderRadius: {
        '2xl': '1rem',
      },
    },
  },

  plugins: [],
};
