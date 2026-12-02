import type { Config } from "tailwindcss";

/**
 * Brand remap: the page code keeps its semantic utility names, while the
 * generated palette becomes the District 4 field-guide palette — warm stone
 * neutrals and jade primary. Do not add a second green/neutral scale.
 */
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        display: ['Lora', 'Georgia', 'Cambria', 'serif'],
      },
      colors: {
        primary: {
          50: "#ecf6f2",
          100: "#d5ebe3",
          200: "#aad8ca",
          300: "#75bdaa",
          400: "#489f8b",
          500: "#2b8371",
          600: "#1e6a5b",
          700: "#1a554a",
          800: "#17443c",
          900: "#143a33",
        },
        emerald: {
          50: "#ecf6f2",
          100: "#d5ebe3",
          200: "#aad8ca",
          300: "#75bdaa",
          400: "#489f8b",
          500: "#2b8371",
          600: "#1e6a5b",
          700: "#1a554a",
          800: "#17443c",
          900: "#143a33",
          950: "#0a211d",
        },
        slate: {
          50: "#f8f5ee",
          100: "#f1ece1",
          200: "#e3dccd",
          300: "#cfc5b2",
          400: "#a99d87",
          500: "#7a6e58",
          600: "#665c49",
          700: "#4c4436",
          800: "#332e25",
          900: "#211e18",
          950: "#15130f",
        },
        clay: {
          50: "#fdf3ee",
          100: "#fae3d7",
          200: "#f4c3ac",
          300: "#ec9a75",
          400: "#e27143",
          500: "#cf5527",
          600: "#b4421d",
          700: "#95351a",
          800: "#792d1b",
          900: "#642719",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(33,30,24,.04), 0 14px 34px -20px rgba(33,30,24,.35)",
        lift: "0 2px 4px rgba(33,30,24,.05), 0 22px 46px -24px rgba(20,58,51,.45)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
};
export default config;
