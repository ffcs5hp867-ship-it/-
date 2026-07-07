import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#f8f1e7",
        ink: "#4b4037",
        muted: "#8b7c6f",
        oat: "#eadfce",
        wood: "#b9916f",
        moss: "#839073",
        clay: "#c69b83",
        linen: "#fffaf2"
      },
      boxShadow: {
        paper: "0 18px 50px rgba(94, 75, 57, 0.12)"
      },
      fontFamily: {
        sans: ["var(--font-soft)", "ui-sans-serif", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;
