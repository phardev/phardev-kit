#!/usr/bin/env node
/**
 * Kit-side check: template/packages/integrations/* ↔ template/docs/integrations/*.md
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const integrationsRoot = join(
  repoRoot,
  "template/packages/integrations",
);
const docsRoot = join(repoRoot, "template/docs/integrations");

const SKIP = new Set([
  "src",
  "node_modules",
  "dist",
  "_template",
  "coverage",
]);

const adapters = readdirSync(integrationsRoot).filter((name) => {
  if (SKIP.has(name) || name.startsWith(".")) return false;
  return statSync(join(integrationsRoot, name)).isDirectory();
});

/** @type {string[]} */
const missing = [];
for (const service of adapters) {
  if (!existsSync(join(docsRoot, `${service}.md`))) missing.push(service);
}
if (missing.length > 0) {
  console.error(
    `check-integrations-docs: missing fiche(s) for: ${missing.join(", ")}`,
  );
  process.exit(1);
}
console.log(`check-integrations-docs OK (${adapters.length} adapter(s))`);
