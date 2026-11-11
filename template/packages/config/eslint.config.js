import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

/** Config ESLint flat minimale partagée (Lot 0). */
export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ["**/dist/**", "**/node_modules/**", "**/.turbo/**"],
  },
);
