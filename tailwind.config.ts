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
        navy: {
          950: "#060B16",
          900: "#0B1324",
          850: "#101B33",
          800: "#162442",
          700: "#1E3158",
        },
        ivory: {
          50: "#FAFBFD",
          100: "#F4F6FA",
          200: "#E8EDF5",
        },
        accent: {
          400: "#38BDF8",
          500: "#0284C7",
          600: "#0369A1",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-source-serif)", "Georgia", "serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(11, 19, 36, 0.05), 0 8px 24px -8px rgba(11, 19, 36, 0.08)",
        "card-hover": "0 4px 12px rgba(11, 19, 36, 0.08), 0 16px 32px -12px rgba(2, 132, 199, 0.14)",
      },
    },
  },
  plugins: [],
};

export default config;
