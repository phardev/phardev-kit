#!/usr/bin/env node
/**
 * Each adapter folder under packages/integrations (≠ _template, src, …)
 * must have docs/integrations/<service>.md (KIT-0022 / ADR-0022).
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "../..");

const SKIP = new Set([
  "src",
  "node_modules",
  "dist",
  "_template",
  "coverage",
]);

function adapterDirs(integrationsRoot) {
  if (!existsSync(integrationsRoot)) return [];
  return readdirSync(integrationsRoot).filter((name) => {
    if (SKIP.has(name) || name.startsWith(".")) return false;
    const abs = join(integrationsRoot, name);
    return statSync(abs).isDirectory();
  });
}

function main() {
  const integrationsRoot = join(projectRoot, "packages/integrations");
  const docsRoot = join(projectRoot, "docs/integrations");
  const adapters = adapterDirs(integrationsRoot);
  /** @type {string[]} */
  const missing = [];
  for (const service of adapters) {
    const fiche = join(docsRoot, `${service}.md`);
    if (!existsSync(fiche)) missing.push(service);
  }
  if (missing.length > 0) {
    console.error(
      `check-integrations-docs: missing fiche(s) for: ${missing.join(", ")}`,
    );
    console.error(`Expected under ${docsRoot}/<service>.md`);
    process.exit(1);
  }
  console.log(
    `check-integrations-docs OK (${adapters.length} adapter(s))`,
  );
}

main();
