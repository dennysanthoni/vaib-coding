/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        puno: {
          lake: "#0E7490",
          navy: "#0F172A",
          amber: "#D97706",
        },
      },
    },
  },
  plugins: [],
};
