import eslint from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

/** Config ESLint flat minimale partagée (Lot 0). */
export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ["**/dist/**", "**/node_modules/**", "**/.turbo/**"],
  },
  // Node scripts / config files — process, console, etc. (no-undef stays on elsewhere).
  {
    files: ["**/scripts/**/*.{js,mjs,cjs}", "**/*.config.{js,mjs,cjs,ts}"],
    languageOptions: {
      globals: globals.node,
    },
  },
);
