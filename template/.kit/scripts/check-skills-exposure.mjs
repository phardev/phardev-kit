#!/usr/bin/env node
/**
 * Vérifie que chaque skill exposé est identique à sa source, qu'aucune
 * exposition orpheline n'existe, et qu'il n'y a pas de conflit de noms (KIT-0027).
 */
import { join } from "node:path";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  allSourcesOrThrow,
  collectSkillSources,
  diffDirectories,
  EXPOSE_TARGETS,
  listExposedSkillNames,
} from "./skills-lib.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "../..");

function main() {
  let failed = false;

  const collected = collectSkillSources(projectRoot);
  if (collected.errors.length > 0) {
    for (const e of collected.errors) {
      console.error(e);
    }
    failed = true;
  }

  let sources;
  try {
    sources = allSourcesOrThrow(projectRoot);
  } catch {
    sources = new Map([...collected.kit, ...collected.local]);
    failed = true;
  }

  for (const target of EXPOSE_TARGETS) {
    const exposed = listExposedSkillNames(projectRoot, target);
    for (const name of exposed) {
      const src = sources.get(name);
      if (!src) {
        console.error(
          `${target}/${name}: aucune source dans .kit/skills/ ni skills/local/`,
        );
        failed = true;
        continue;
      }
      const diffs = diffDirectories(src, join(projectRoot, target, name));
      for (const d of diffs) {
        console.error(`${target}/${name}: ${d}`);
        failed = true;
      }
    }

    for (const name of sources.keys()) {
      if (!exposed.includes(name)) {
        console.error(
          `${target}/${name}: source non exposée — lance: node .kit/scripts/expose-skills.mjs`,
        );
        failed = true;
      }
    }
  }

  if (failed) {
    process.exit(1);
  }
  console.log("skills exposure OK");
}

main();
