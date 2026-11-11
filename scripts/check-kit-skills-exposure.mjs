#!/usr/bin/env node
/**
 * Fail if root `.cursor/skills/` / `.claude/skills/` diverge from
 * `template/.kit/skills/` (dogfooding check).
 *
 * Usage: node scripts/check-kit-skills-exposure.mjs
 */
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  allSourcesOrThrow,
  collectSkillSources,
  diffDirectories,
  EXPOSE_TARGETS,
  listExposedSkillNames,
} from "../template/.kit/scripts/skills-lib.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const templateRoot = join(repoRoot, "template");

function main() {
  let failed = false;

  const collected = collectSkillSources(templateRoot);
  if (collected.errors.length > 0) {
    for (const e of collected.errors) {
      console.error(e);
    }
    failed = true;
  }

  let sources;
  try {
    sources = allSourcesOrThrow(templateRoot);
  } catch {
    sources = new Map([...collected.kit, ...collected.local]);
    failed = true;
  }

  for (const target of EXPOSE_TARGETS) {
    const exposed = listExposedSkillNames(repoRoot, target);
    for (const name of exposed) {
      const src = sources.get(name);
      if (!src) {
        console.error(
          `${target}/${name}: aucune source dans template/.kit/skills/`,
        );
        failed = true;
        continue;
      }
      const diffs = diffDirectories(src, join(repoRoot, target, name));
      for (const d of diffs) {
        console.error(`${target}/${name}: ${d}`);
        failed = true;
      }
    }

    for (const name of sources.keys()) {
      if (!exposed.includes(name)) {
        console.error(
          `${target}/${name}: source non exposée — lance: node scripts/expose-kit-skills.mjs`,
        );
        failed = true;
      }
    }
  }

  if (failed) {
    process.exit(1);
  }
  console.log("kit skills exposure OK");
}

main();
