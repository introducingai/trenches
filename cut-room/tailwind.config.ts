import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "rgb(var(--color-ink) / <alpha-value>)",
        theater: "rgb(var(--color-theater) / <alpha-value>)",
        panel: "rgb(var(--color-panel) / <alpha-value>)",
        blood: "rgb(var(--color-blood) / <alpha-value>)",
        alert: "rgb(var(--color-alert) / <alpha-value>)",
        bone: "rgb(var(--color-bone) / <alpha-value>)",
        muted: "rgb(var(--color-muted) / <alpha-value>)",
        monitor: "rgb(var(--color-monitor) / <alpha-value>)",
        gold: "#ffd84d",
        silver: "#bcc4d6",
        bronze: "#d68555",
      },
      boxShadow: {
        terminal: "0 0 0 1px rgba(195,152,114,.18), 0 18px 54px rgba(0,0,0,.34)",
        pulse: "0 0 28px rgba(195,152,114,.32)",
      },
      fontFamily: {
        mono: ["var(--font-machine)", "Consolas", "ui-monospace", "monospace"],
      },
      backgroundImage: {
        "surgery-grid":
          "linear-gradient(rgba(195,152,114,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(195,152,114,.08) 1px, transparent 1px)",
      },
      animation: {
        scan: "scan 7s linear infinite",
        blink: "blink 1.1s steps(2, start) infinite",
      },
      keyframes: {
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
        blink: {
          "50%": { opacity: "0.25" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
