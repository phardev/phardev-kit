#!/usr/bin/env node
/**
 * Dogfood kit skills into this repo: copy template/.kit/skills → root
 * `.cursor/skills/` and `.claude/skills/` (flattened skill names, KIT-0027).
 *
 * Usage: node scripts/expose-kit-skills.mjs
 */
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  allSourcesOrThrow,
  exposeSkills,
} from "../template/.kit/scripts/skills-lib.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const templateRoot = join(repoRoot, "template");

function main() {
  let sources;
  try {
    sources = allSourcesOrThrow(templateRoot);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(msg);
    process.exit(1);
  }

  // Sources live under template/; expose targets are at the kit repo root.
  exposeSkills(repoRoot, sources);
  console.log(
    `kit skills exposés: ${sources.size} → .cursor/skills/ et .claude/skills/`,
  );
}

main();
