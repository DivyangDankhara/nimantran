// Shared ESLint flat-config preset. See docs/engineering/02 and 08.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

/** @type {import("eslint").Linter.Config[]} */
export const baseConfig = [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // No `any` in committed code (docs/engineering/02).
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // NOTE: `consistent-type-imports` is intentionally NOT enforced — its autofix
      // rewrites NestJS DI constructor-param imports to `import type`, which breaks
      // emitted decorator metadata. "Prefer import type" stays advisory (docs/engineering/02).
    },
  },
  // CommonJS files (e.g. *.cjs config/presets) get the Node CJS globals.
  {
    files: ["**/*.cjs"],
    languageOptions: {
      sourceType: "commonjs",
      globals: {
        module: "writable",
        require: "readonly",
        exports: "writable",
        process: "readonly",
        __dirname: "readonly",
        __filename: "readonly",
      },
    },
  },
  // Prettier last: turns off all formatting-related rules.
  prettier,
];

export default baseConfig;
