// Root ESLint flat config — references the shared preset (see docs/engineering/01).
import { baseConfig } from "@nimantran/config/eslint";

export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/coverage/**",
      "**/public/**", // static assets (incl. the copied pdf.js worker)
      "apps/web/scripts/**", // node build helpers
    ],
  },
  ...baseConfig,
];
