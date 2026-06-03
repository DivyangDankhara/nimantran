/**
 * Shared Tailwind preset (design tokens live here; apps reference, never copy).
 * See docs/engineering/03. Pinned to Tailwind v3; v4 is a deliberate major migration.
 * @type {Partial<import("tailwindcss").Config>}
 */
module.exports = {
  theme: {
    extend: {
      fontFamily: {
        // Content fonts are embedded in the render pipeline; UI uses Noto for Indic parity.
        sans: ["var(--font-sans)", "Noto Sans", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
