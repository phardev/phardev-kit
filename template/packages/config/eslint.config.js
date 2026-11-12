import eslint from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

const verifiedSessionMintMessage =
  "Do not cast/satisfies to VerifiedSession — only packages/auth and engine/test-session may mint sessions (F-02)";

const testSessionImportMessage =
  "createTestSession is test-only — import only from *.test.* or tests/** (F-02)";

const appsDbImportMessage =
  "apps must not import @repo/db — call @repo/core only (KIT-0003)";

const hardcodedTokenMessage =
  "Use design tokens — no hardcoded hex/rgb/hsl or arbitrary px sizes (KIT-0021)";

/** Config ESLint flat partagée (Lot 0 + Lot 4b guards). */
export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ["**/dist/**", "**/node_modules/**", "**/.turbo/**"],
  },
  {
    files: [
      "**/scripts/**/*.{js,mjs,cjs}",
      "**/*.config.{js,mjs,cjs,ts}",
      "**/*.test.{js,mjs,cjs}",
      "**/contract.test.mjs",
    ],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    ignores: [
      "**/packages/auth/**",
      "**/mint-session.ts",
      "**/engine/test-session.ts",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            'TSAsExpression[typeAnnotation.typeName.name="VerifiedSession"]',
          message: verifiedSessionMintMessage,
        },
        {
          selector:
            'TSSatisfiesExpression[typeAnnotation.typeName.name="VerifiedSession"]',
          message: verifiedSessionMintMessage,
        },
      ],
    },
  },
  {
    files: ["**/*.{ts,tsx,js,mjs}"],
    ignores: [
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/*.test.js",
      "**/*.test.mjs",
      "**/tests/**",
      "**/engine/test-session.ts",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/test-session",
                "**/test-session.ts",
                "**/engine/test-session",
                "**/engine/test-session.ts",
              ],
              message: testSessionImportMessage,
            },
          ],
        },
      ],
    },
  },
  // KIT-0003 — apps never import packages/db (combined with test-session ban).
  {
    files: ["**/apps/**/*.{ts,tsx,js,mjs}"],
    ignores: [
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/*.test.js",
      "**/*.test.mjs",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@repo/db",
              message: appsDbImportMessage,
            },
          ],
          patterns: [
            {
              group: [
                "**/packages/db",
                "**/packages/db/**",
                "**/test-session",
                "**/test-session.ts",
                "**/engine/test-session",
                "**/engine/test-session.ts",
              ],
              message: `${appsDbImportMessage} / ${testSessionImportMessage}`,
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      "**/apps/web/src/**/*.{ts,tsx}",
      "**/packages/ui/src/components/**/*.{ts,tsx}",
      "**/packages/ui/src/patterns/**/*.{ts,tsx}",
      "**/packages/ui/src/lib/**/*.{ts,tsx}",
    ],
    ignores: ["**/tokens/**", "**/css/**", "**/generate/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "Literal[value=/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\\b/]",
          message: hardcodedTokenMessage,
        },
        {
          selector: "Literal[value=/rgb[a]?\\(/i]",
          message: hardcodedTokenMessage,
        },
        {
          selector: "Literal[value=/hsl[a]?\\(/i]",
          message: hardcodedTokenMessage,
        },
        {
          selector:
            "TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b/]",
          message: hardcodedTokenMessage,
        },
        {
          selector:
            "TemplateElement[value.raw=/\\[[^\\]]*\\d+(?:px|rem|em)[^\\]]*\\]/]",
          message: hardcodedTokenMessage,
        },
        {
          selector:
            "Literal[value=/\\[[^\\]]*\\d+(?:px|rem|em)[^\\]]*\\]/]",
          message: hardcodedTokenMessage,
        },
      ],
    },
  },
);
