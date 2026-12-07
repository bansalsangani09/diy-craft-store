/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        linen: "#FAF7F2",
        oat: "#F2ECE3",
        sand: "#E5DDD0",
        espresso: "#1F1B18",
        charcoal: "#59524C",
        clay: {
          DEFAULT: "#B85D3B",
          dark: "#99492B",
          soft: "#F4E7E1",
        },
        sage: {
          DEFAULT: "#4B6052",
          dark: "#3A4B40",
          soft: "#E7EEE9",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(31, 27, 24, 0.04), 0 10px 30px -12px rgba(31, 27, 24, 0.08)",
        elevated: "0 18px 45px -15px rgba(31, 27, 24, 0.14)",
      },
    },
  },
  plugins: [],
};
