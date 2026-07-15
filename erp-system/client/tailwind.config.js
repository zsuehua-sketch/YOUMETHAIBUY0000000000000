/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#161A24",
        sidebar: "#1B2130",
        sidebarHover: "#252C40",
        accent: "#2F7B6C",
        accentDark: "#245F54",
        warn: "#C97A3D",
        danger: "#B3453D",
        canvas: "#F6F6F3",
        line: "#E6E4DD",
      },
      fontFamily: {
        sans: ["Sarabun", "Noto Sans SC", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
