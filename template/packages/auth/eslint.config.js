import base from "@repo/config/eslint";

/** Better Auth plugin generics force a structural `any` on the facade. */
export default [
  ...base,
  {
    files: ["**/create-auth.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
];
