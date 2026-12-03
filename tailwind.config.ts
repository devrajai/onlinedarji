import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#faf6f0",
        sand: "#f3ece2",
        surface: "#fffdfa",
        ink: "#2a211a",
        dim: "#7a6a5b",
        faint: "#a3948a",
        clay: "#c2410c",
        "clay-soft": "#fbe9dd",
        sage: "#4d7c0f",
        "sage-soft": "#eaf3d8",
        gold: "#b45309",
        "gold-soft": "#fdf0d8",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
