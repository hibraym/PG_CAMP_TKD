import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        tkd: {
          blue: "#0047AB",
          red: "#C8102E",
          gold: "#D4AF37",
          dark: "#111827",
          slate: "#1E293B",
        }
      },
    },
  },
  plugins: [],
};
export default config;
