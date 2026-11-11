import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot } from "../scripts/db-test-env.mjs";

test("kit skills copies diverging from template/.kit/skills → check fails", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-skills-dogfood-"));
  try {
    // Minimal fake layout mirroring the dogfood check contract.
    mkdirSync(join(dir, "template", ".kit", "skills", "phardev", "demo"), {
      recursive: true,
    });
    writeFileSync(
      join(dir, "template", ".kit", "skills", "phardev", "demo", "SKILL.md"),
      "# demo\n",
      "utf8",
    );
    mkdirSync(join(dir, ".cursor", "skills", "demo"), { recursive: true });
    mkdirSync(join(dir, ".claude", "skills", "demo"), { recursive: true });
    writeFileSync(
      join(dir, ".cursor", "skills", "demo", "SKILL.md"),
      "# demo\n",
      "utf8",
    );
    writeFileSync(
      join(dir, ".claude", "skills", "demo", "SKILL.md"),
      "# tampered\n",
      "utf8",
    );

    // Run the real check script against this fixture by rewriting cwd via
    // a thin wrapper that points template/ + expose roots at `dir`.
    const check = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
import { join } from "node:path";
import {
  allSourcesOrThrow,
  collectSkillSources,
  diffDirectories,
  EXPOSE_TARGETS,
  listExposedSkillNames,
} from ${JSON.stringify(join(repoRoot, "template/.kit/scripts/skills-lib.mjs"))};

const repoRoot = ${JSON.stringify(dir)};
const templateRoot = join(repoRoot, "template");
let failed = false;
const collected = collectSkillSources(templateRoot);
if (collected.errors.length) { for (const e of collected.errors) console.error(e); failed = true; }
const sources = allSourcesOrThrow(templateRoot);
for (const target of EXPOSE_TARGETS) {
  const exposed = listExposedSkillNames(repoRoot, target);
  for (const name of exposed) {
    const src = sources.get(name);
    if (!src) { console.error(target + "/" + name + ": aucune source"); failed = true; continue; }
    for (const d of diffDirectories(src, join(repoRoot, target, name))) {
      console.error(target + "/" + name + ": " + d);
      failed = true;
    }
  }
  for (const name of sources.keys()) {
    if (!exposed.includes(name)) {
      console.error(target + "/" + name + ": source non exposée");
      failed = true;
    }
  }
}
process.exit(failed ? 1 : 0);
`,
      ],
      { encoding: "utf8", cwd: dir },
    );

    assert.notEqual(check.status, 0, check.stdout + check.stderr);
    assert.match(`${check.stdout}${check.stderr}`, /contenu différent|différent/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("check:kit-skills passes on the real kit repo after expose", () => {
  const expose = spawnSync(
    process.execPath,
    [join(repoRoot, "scripts/expose-kit-skills.mjs")],
    { encoding: "utf8", cwd: repoRoot },
  );
  assert.equal(expose.status, 0, expose.stdout + expose.stderr);

  const check = spawnSync(
    process.execPath,
    [join(repoRoot, "scripts/check-kit-skills-exposure.mjs")],
    { encoding: "utf8", cwd: repoRoot },
  );
  assert.equal(check.status, 0, check.stdout + check.stderr);
  assert.match(check.stdout, /kit skills exposure OK/);
});
