#!/usr/bin/env node
/**
 * Regenerates src/css/tokens.css from the active TypeScript theme.
 * Usage: pnpm --filter @repo/ui generate:tokens
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "src/css/tokens.css");
const tokens = join(root, "src/tokens/index.ts");
const gen = join(root, "src/generate/to-css-vars.ts");

const code = `
import { writeFileSync } from "node:fs";
import { activeTheme } from ${JSON.stringify(tokens)};
import { themeToCssVars } from ${JSON.stringify(gen)};
writeFileSync(${JSON.stringify(out)}, themeToCssVars(activeTheme));
console.log("Wrote " + ${JSON.stringify(out)} + " (theme=" + activeTheme.name + ")");
`;

const result = spawnSync(
  process.execPath,
  ["--experimental-strip-types", "--input-type=module", "-e", code],
  { cwd: root, encoding: "utf8" },
);
if (result.status !== 0) {
  console.error(result.stderr || result.stdout);
  process.exit(result.status ?? 1);
}
process.stdout.write(result.stdout);
