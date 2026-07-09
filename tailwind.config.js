/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: "#07130b",
          900: "#0b2013",
          800: "#123a1e",
          700: "#1c5a2c",
          600: "#2a7a3c",
        },
        flood: {
          400: "#ffe9a8",
          500: "#ffd873",
          600: "#f5b942",
        },
        willow: {
          300: "#e8c99a",
          400: "#d4a86a",
          500: "#a97a45",
        },
        ball: {
          500: "#b8302f",
          600: "#8f1f1f",
        },
        glass: "rgba(255,255,255,0.06)",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      backdropBlur: {
        xs: "2px",
      },
      keyframes: {
        floatUp: {
          "0%": { transform: "translateY(0)", opacity: "0.6" },
          "100%": { transform: "translateY(-40px)", opacity: "0" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        floatUp: "floatUp 4s ease-in infinite",
        shimmer: "shimmer 2.5s linear infinite",
      },
    },
  },
  plugins: [],
};
