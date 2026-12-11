import type { Config } from "tailwindcss";

// Дизайн-система TIS v4: слоновая кость, бордо, графит — академическая редакционная эстетика
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#252525", 2: "#2E2E2E", 3: "#3A3A3A", 4: "#4A4A4A" },
        paper: { DEFAULT: "#F8F6F0", 2: "#E9E6DF" },
        stone: { DEFAULT: "#E9E6DF", 2: "#DCD7CC" },
        cobalt: { DEFAULT: "#681E32", soft: "#F3EBEA", deep: "#521526" },
        violet: { DEFAULT: "#681E32", soft: "#F3EBEA", deep: "#521526" },
        burgundy: { DEFAULT: "#681E32", soft: "#F3EBEA", deep: "#521526" },
        wine: { DEFAULT: "#8C4658", soft: "#F4EBEC" },
        pink: { DEFAULT: "#8C4658", soft: "#F4EBEC" },
        sky: { DEFAULT: "#4D6070", soft: "#ECEEEF" },
        lime: { DEFAULT: "#D8CBA6", soft: "#F2EDE0", deep: "#6E5C2C" },
        orange: { DEFAULT: "#A16F3A", soft: "#F4ECE0" },
        sun: { DEFAULT: "#B38D4A", soft: "#F4EEE1" },
        gold: { DEFAULT: "#93702F", soft: "#F2ECDE" },
        coral: { DEFAULT: "#A13D2D", soft: "#F6EAE6" },
        mint: { DEFAULT: "#4C6B54", soft: "#E9EEE8" },
        mute: "#77736B",
        line: "#E2DED5",
      },
      fontFamily: {
        sans: ["'Inter Variable'", "Inter", "system-ui", "sans-serif"],
        display: ["'Cormorant Garamond'", "Georgia", "serif"],
        serif: ["'Cormorant Garamond'", "Georgia", "serif"],
      },
      borderRadius: { lg: "4px", xl: "4px", "2xl": "6px", "3xl": "8px", xl2: "4px", xl3: "6px" },
      boxShadow: {
        card: "none",
        lift: "0 30px 60px -40px rgba(37,37,37,.35)",
        pop: "0 18px 40px -24px rgba(37,37,37,.30), 0 0 0 1px rgba(37,37,37,.06)",
        glow: "none",
      },
      letterSpacing: { tightest: "-0.02em", label: "0.18em" },
      keyframes: {
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        shake: { "25%": { transform: "translateX(-4px)" }, "75%": { transform: "translateX(4px)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        rise: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: { marquee: "marquee 50s linear infinite", shake: "shake .3s", rise: "rise .4s cubic-bezier(.2,.7,.2,1) both", float: "float 6s ease-in-out infinite" },
    },
  },
  plugins: [],
};
export default config;
