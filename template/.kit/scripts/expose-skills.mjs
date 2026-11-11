#!/usr/bin/env node
/**
 * Copie les skills depuis `.kit/skills/` et `skills/local/` vers
 * `.cursor/skills/` et `.claude/skills/` (KIT-0027).
 */
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { allSourcesOrThrow, exposeSkills } from "./skills-lib.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "../..");

function main() {
  let sources;
  try {
    sources = allSourcesOrThrow(projectRoot);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(msg);
    process.exit(1);
  }

  exposeSkills(projectRoot, sources);
  console.log(
    `skills exposés: ${sources.size} → .cursor/skills/ et .claude/skills/`,
  );
}

main();
