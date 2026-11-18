import js from "@eslint/js";
import globals from "globals";

/** Lint racine kit (scripts + tests/ci) — Lot 7 F. */
export default [
  {
    ignores: [
      "template/**",
      "node_modules/**",
      ".pnpm-store/**",
      ".claude/**",
      ".cursor/**",
      "skills/**",
      "docs/**",
      "tests/**",
      "!tests/ci/**",
    ],
  },
  {
    ...js.configs.recommended,
    files: ["scripts/**/*.{js,mjs}", "tests/ci/**/*.{js,mjs}", "eslint.config.js"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: { ...globals.node },
    },
    rules: {
      ...js.configs.recommended.rules,
      "no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
];
