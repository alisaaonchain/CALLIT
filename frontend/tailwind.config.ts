import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        pitch: "#00ff87",
        "pitch-dark": "#00cc6a",
        surface: "#111111",
        "surface-light": "#1a1a1a",
        "surface-lighter": "#222222",
      },
      fontFamily: {
        condensed: ["Barlow Condensed", "sans-serif"],
        mono: ["DM Mono", "monospace"],
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
