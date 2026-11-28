import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        cream: { 50: "#FFFBF4", 100: "#FFF4E2", 200: "#FFE7C4" },
        tang: { 100: "#FFE3D3", 200: "#FFC4A3", 300: "#FF9A68", 400: "#F97316", 500: "#E85D1A", 600: "#C24E12", 700: "#9A3E0E" },
        cocoa: { 500: "#7A5C48", 700: "#4A3226", 900: "#1C1410" },
        leaf: { 400: "#4ADE80", 500: "#22A35A", 600: "#178A49" }
      },
      fontFamily: {
        display: ["Archivo", "system-ui", "sans-serif"],
        sans: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"]
      },
      boxShadow: {
        hard: "6px 6px 0 #1C1410",
        "hard-sm": "3px 3px 0 #1C1410",
        lift: "0 18px 40px rgba(28,20,16,.20)",
        soft: "0 10px 30px rgba(28,20,16,.12)"
      }
    }
  },
  plugins: []
};
export default config;
