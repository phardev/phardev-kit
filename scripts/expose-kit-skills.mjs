#!/usr/bin/env node
/**
 * Dogfood kit skills into this repo: copy template/.kit/skills (+ skills/kit)
 * → root `.cursor/skills/` and `.claude/skills/` (flattened skill names, KIT-0027).
 *
 * `skills/kit/` = skills du repo kit seulement (jamais dans les projets générés).
 *
 * Usage: node scripts/expose-kit-skills.mjs
 */
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  allSourcesOrThrow,
  collectSkillsFromRoot,
  exposeSkills,
} from "../template/.kit/scripts/skills-lib.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const templateRoot = join(repoRoot, "template");
const kitOnlySkillsRoot = join(repoRoot, "skills", "kit");

/**
 * @returns {Map<string, string>}
 */
function collectAllDogfoodSources() {
  const sources = allSourcesOrThrow(templateRoot);
  const kitOnly = collectSkillsFromRoot(kitOnlySkillsRoot, "skills/kit");
  if (kitOnly.errors.length > 0) {
    const err = new Error(kitOnly.errors.join("\n"));
    err.name = "SkillSourceError";
    throw err;
  }
  for (const [name, abs] of kitOnly.skills) {
    if (sources.has(name)) {
      throw new Error(
        `skill kit-only "${name}" entre en conflit avec le template (${sources.get(name)})`,
      );
    }
    sources.set(name, abs);
  }
  return sources;
}

function main() {
  let sources;
  try {
    sources = collectAllDogfoodSources();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(msg);
    process.exit(1);
  }

  // Sources live under template/ (+ skills/kit) ; expose targets at kit repo root.
  exposeSkills(repoRoot, sources);
  console.log(
    `kit skills exposés: ${sources.size} → .cursor/skills/ et .claude/skills/`,
  );
}

main();
