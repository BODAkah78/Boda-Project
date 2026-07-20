import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        neon: {
          DEFAULT: "#A855F7",
          purple: "#A855F7",
          dim: "#7c3aed",
          dark: "#0a0a0f",
          card: "#1a1a2e",
          border: "#2a2a3a",
        },
        "dark-bg": "#0a0a0a",
        "card-bg": "#1a1a2e",
      },
      boxShadow: {
        neon: "0 0 10px #A855F7, 0 0 40px #A855F780",
        "neon-sm": "0 0 8px rgba(168, 85, 247, 0.35)",
        "neon-lg": "0 0 20px #A855F7, 0 0 60px #A855F766",
        gold: "0 0 12px #FFD700, 0 0 28px #FFD70066",
        silver: "0 0 12px #C0C0C0, 0 0 28px #C0C0C066",
        bronze: "0 0 12px #CD7F32, 0 0 28px #CD7F3266",
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "neon-gradient":
          "linear-gradient(135deg, #A855F7 0%, #7c3aed 50%, #6d28d9 100%)",
        "grid-neon":
          "linear-gradient(rgba(168,85,247,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(168,85,247,0.06) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "48px 48px",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { textShadow: "0 0 10px #A855F7, 0 0 20px #A855F780" },
          "50%": { textShadow: "0 0 20px #A855F7, 0 0 40px #A855F7, 0 0 60px #A855F760" },
        },
        "border-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 1px rgba(168,85,247,0.3)" },
          "50%": { boxShadow: "0 0 0 1px rgba(168,85,247,0.7), 0 0 20px rgba(168,85,247,0.25)" },
        },
      },
      animation: {
        "pulse-glow": "pulse-glow 2.5s ease-in-out infinite",
        "border-pulse": "border-pulse 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
