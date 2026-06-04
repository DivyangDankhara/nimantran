/**
 * Shared Tailwind preset (design tokens live here; apps reference, never copy).
 * See docs/engineering/03. Pinned to Tailwind v3; v4 is a deliberate major migration.
 * @type {Partial<import("tailwindcss").Config>}
 */
module.exports = {
  theme: {
    extend: {
      fontFamily: {
        // UI body uses Inter; Noto kept in the stack for Indic parity.
        sans: ["var(--font-sans)", "Noto Sans", "system-ui", "sans-serif"],
        // Display/headings — festive, elegant serif.
        serif: ["var(--font-serif)", "Georgia", "Cambria", "serif"],
        // Indic display serifs for invitation text (loaded via next/font in layout).
        gujarati: ["var(--font-gujarati)", "Noto Serif Gujarati", "serif"],
        devanagari: ["var(--font-devanagari)", "Noto Serif Devanagari", "serif"],
      },
      colors: {
        // Brand palette — festive Indian wedding (maroon + marigold gold on cream).
        maroon: {
          50: "#fdf2f4",
          100: "#fce4e9",
          200: "#f9c9d4",
          300: "#f29fb2",
          400: "#e76a89",
          500: "#d83f64",
          600: "#c2284e",
          700: "#a31d40",
          800: "#7d1a35",
          900: "#5c1528",
          950: "#3a0c18",
        },
        gold: {
          50: "#fdf9ec",
          100: "#faf0cd",
          200: "#f4df97",
          300: "#edc95f",
          400: "#e6b13a",
          500: "#d4a437",
          600: "#b9862a",
          700: "#946322",
          800: "#7a4f22",
          900: "#684320",
          950: "#3c2410",
        },
        marigold: {
          400: "#ffb43d",
          500: "#fb9913",
          600: "#e07a00",
        },
        cream: {
          50: "#fdfbf6",
          100: "#fbf6ec",
          200: "#f6ecd6",
          300: "#eeddb8",
        },
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s ease-out both",
        "fade-in": "fade-in 0.9s ease-out both",
        float: "float 7s ease-in-out infinite",
        "spin-slow": "spin-slow 60s linear infinite",
      },
    },
  },
  plugins: [],
};
