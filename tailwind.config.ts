import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx,mdx}"],
  future: {
    // Apply hover:/group-hover: styles only on devices that can hover (avoids sticky hover after a tap on mobile).
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef5fb",
          100: "#d7e6f4",
          200: "#b0cde9",
          300: "#7cabda",
          400: "#4787c6",
          500: "#1f68a9",
          600: "#0F4C81",
          700: "#0d4069",
          800: "#0b3657",
          900: "#092b45",
        },
        action: {
          50: "#fff3ed",
          100: "#ffe3d4",
          200: "#ffc3a8",
          300: "#ff9a71",
          400: "#FF6B35",
          500: "#f2541d",
          600: "#d83e0d",
          700: "#b32f0b",
          800: "#8e2910",
          900: "#732610",
        },
        success: {
          50: "#e6fff7",
          100: "#c2ffe9",
          200: "#85fbd6",
          300: "#3ff0bf",
          400: "#00C896",
          500: "#00a87d",
          600: "#008a67",
          700: "#006e54",
          800: "#005744",
          900: "#004739",
        },
        ink: "#1A1A1A",
        mist: "#F5F7FA",
      },
      fontFamily: {
        heading: ["var(--font-poppins)", "Poppins", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["var(--font-inter)", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,76,129,.06), 0 8px 24px -12px rgba(15,76,129,.18)",
        pop: "0 12px 40px -12px rgba(15,76,129,.35)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up .4s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
