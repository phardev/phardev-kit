import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { exposeSkills } from "../template/.kit/scripts/skills-lib.mjs";

test("exposeSkills no-op when copies already identical (#041)", () => {
  const root = mkdtempSync(join(tmpdir(), "expose-noop-"));
  try {
    const src = join(root, ".kit/skills/phardev/pr-review");
    mkdirSync(src, { recursive: true });
    writeFileSync(join(src, "SKILL.md"), "# pr-review\nstable\n", "utf8");

    const sources = new Map([["pr-review", src]]);
    exposeSkills(root, sources);

    const cursorSkill = join(root, ".cursor/skills/pr-review/SKILL.md");
    const before = statSync(cursorSkill).mtimeMs;
    const contentBefore = readFileSync(cursorSkill);

    // Second expose must not rewrite identical trees
    exposeSkills(root, sources);
    const after = statSync(cursorSkill).mtimeMs;
    const contentAfter = readFileSync(cursorSkill);

    assert.ok(contentBefore.equals(contentAfter));
    assert.equal(after, before, "mtime must stay when already identical");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("exposeSkills rewrites when content diverged (#041)", () => {
  const root = mkdtempSync(join(tmpdir(), "expose-rewrite-"));
  try {
    const src = join(root, ".kit/skills/phardev/pr-review");
    mkdirSync(src, { recursive: true });
    writeFileSync(join(src, "SKILL.md"), "# pr-review\nv1\n", "utf8");
    const sources = new Map([["pr-review", src]]);
    exposeSkills(root, sources);

    writeFileSync(join(src, "SKILL.md"), "# pr-review\nv2\n", "utf8");
    exposeSkills(root, sources);

    assert.equal(
      readFileSync(join(root, ".cursor/skills/pr-review/SKILL.md"), "utf8"),
      "# pr-review\nv2\n",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
