/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#0b0d12",
        panel: "#0e121b",
        card: "#0f1422",
        border: "#23283a",
        primary: { DEFAULT: "#7c5cff", 600: "#5b37ff" },
        good: "#2dd4bf",
        warn: "#eab308",
        bad: "#ef4444",
        muted: "#a5aec3",
        text: "#eef1f8",
      },
      boxShadow: { glass: "0 12px 40px rgba(0,0,0,.35)" },
    },
  },
  plugins: [],
};
