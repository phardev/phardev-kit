import eslint from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

const verifiedSessionMintMessage =
  "Do not cast/satisfies to VerifiedSession — only packages/auth and engine/test-session may mint sessions (F-02)";

const testSessionImportMessage =
  "createTestSession is test-only — import only from *.test.* or tests/** (F-02)";

const appsDbImportMessage =
  "apps must not import @repo/db — call @repo/core only (KIT-0003)";

const sqlUnsafeMessage =
  "Do not use sql.unsafe / sql.raw — use parameterized queries only (injection guard)";

const hardcodedTokenMessage =
  "Use design tokens — no hardcoded hex/rgb/hsl/oklch, scale-[…], or arbitrary Tailwind values (KIT-0021)";

/**
 * F-02 — ban casting/satisfies to VerifiedSession outside mint sites.
 * Exported for regression tests (must appear in EVERY no-restricted-syntax block).
 */
export const verifiedSessionSyntaxSelectors = [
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
];

/**
 * Ban postgres.js / drizzle raw SQL helpers.
 * Exported for regression tests (must appear in EVERY no-restricted-syntax block).
 */
export const sqlUnsafeSyntaxSelectors = [
  {
    selector:
      "CallExpression[callee.type='MemberExpression'][callee.object.name='sql'][callee.property.name='unsafe']",
    message: sqlUnsafeMessage,
  },
  {
    selector:
      "CallExpression[callee.type='MemberExpression'][callee.object.name='sql'][callee.property.name='raw']",
    message: sqlUnsafeMessage,
  },
];

/** KIT-0021 — no hardcoded colors / arbitrary sizes outside token pipelines. */
export const hardcodedTokenSyntaxSelectors = [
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
    selector: "Literal[value=/oklch\\s*\\(/i]",
    message: hardcodedTokenMessage,
  },
  {
    selector: "TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b/]",
    message: hardcodedTokenMessage,
  },
  {
    selector: "TemplateElement[value.raw=/oklch\\s*\\(/i]",
    message: hardcodedTokenMessage,
  },
  {
    selector:
      "TemplateElement[value.raw=/\\[[^\\]]*\\d+(?:px|rem|em)[^\\]]*\\]/]",
    message: hardcodedTokenMessage,
  },
  {
    selector: "Literal[value=/\\[[^\\]]*\\d+(?:px|rem|em)[^\\]]*\\]/]",
    message: hardcodedTokenMessage,
  },
  // scale-[0.97] / arbitrary Tailwind bracket values (use --token-* instead)
  {
    selector: "Literal[value=/scale-\\[[^\\]]+\\]/]",
    message: hardcodedTokenMessage,
  },
  {
    selector: "TemplateElement[value.raw=/scale-\\[[^\\]]+\\]/]",
    message: hardcodedTokenMessage,
  },
  {
    selector: "Literal[value=/(?:^|[\\s\"'`])[\\w:-]*\\[[\\d.]+\\]/]",
    message: hardcodedTokenMessage,
  },
  {
    selector: "TemplateElement[value.raw=/(?:^|[\\s\"'`])[\\w:-]*\\[[\\d.]+\\]/]",
    message: hardcodedTokenMessage,
  },
];

/** Security syntax that must never be dropped when extending no-restricted-syntax. */
export const securitySyntaxSelectors = [
  ...verifiedSessionSyntaxSelectors,
  ...sqlUnsafeSyntaxSelectors,
];

const mintSiteIgnores = [
  "**/packages/auth/**",
  "**/mint-session.ts",
  "**/engine/test-session.ts",
];

/**
 * Documented KIT-0021 exceptions (hex/rgb live here by design):
 * - tokens/** — theme source of truth
 * - css/** — generated from tokens
 * - generate/** — token → CSS / NativeWind converters
 */
const uiTokenPipelineIgnores = [
  "**/packages/ui/**/tokens/**",
  "**/packages/ui/**/css/**",
  "**/packages/ui/**/generate/**",
];

/**
 * Flat config: a later `no-restricted-syntax` / `no-restricted-imports` for the
 * same file **replaces** the earlier options entirely. Every block that sets
 * these rules therefore repeats the full selector/path set for its zone.
 */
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
  // Zone: all TS — security syntax (VerifiedSession + sql.unsafe/sql.raw).
  {
    files: ["**/*.{ts,tsx}"],
    ignores: mintSiteIgnores,
    rules: {
      "no-restricted-syntax": ["error", ...securitySyntaxSelectors],
    },
  },
  // Zone: apps/web + packages/ui — security syntax + anti-hardcoded tokens.
  // Exceptions for hardcoded values: tokens / css / generate only (see above).
  {
    files: [
      "**/apps/web/**/*.{ts,tsx}",
      "**/packages/ui/**/*.{ts,tsx}",
    ],
    ignores: [...mintSiteIgnores, ...uiTokenPipelineIgnores],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...securitySyntaxSelectors,
        ...hardcodedTokenSyntaxSelectors,
      ],
    },
  },
  // F-02 — ban importing test-session outside tests.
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
  // KIT-0003 — apps never import packages/db (merged with test-session ban).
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
