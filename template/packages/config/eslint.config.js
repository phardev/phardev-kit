import eslint from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

const verifiedSessionMintMessage =
  "Do not cast/satisfies to VerifiedSession — only packages/auth and engine/test-session may mint sessions (F-02)";

const testSessionImportMessage =
  "createTestSession is test-only — import only from *.test.* or tests/** (F-02)";

const appsDbImportMessage =
  "apps must not import @repo/db — call @repo/core only (KIT-0003)";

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
);
