/**
 * #126 / 041 — check-skills-exposure must run BEFORE expose-skills in
 * ci:local and CI so a divergent committed copy fails instead of silent heal.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

/**
 * @param {string} source
 * @param {string} label
 */
function assertCheckBeforeExpose(source, label) {
  const checkIdx = source.indexOf("check-skills-exposure");
  const exposeIdx = source.indexOf("expose-skills");
  assert.ok(checkIdx >= 0, `${label}: missing check-skills-exposure`);
  assert.ok(exposeIdx >= 0, `${label}: missing expose-skills`);
  assert.ok(
    checkIdx < exposeIdx,
    `${label}: check-skills-exposure must appear before expose-skills ` +
      `(found check@${checkIdx}, expose@${exposeIdx})`,
  );
}

test("template ci-local kit-guards: check before expose (#041)", () => {
  const src = readFileSync(
    join(root, "template/.kit/scripts/ci/ci-local.mjs"),
    "utf8",
  );
  assertCheckBeforeExpose(src, "ci-local.mjs");
});

test("template CI workflow: check before expose (#041)", () => {
  const src = readFileSync(
    join(root, "template/.github/workflows/ci.yml"),
    "utf8",
  );
  assertCheckBeforeExpose(src, "ci.yml");
});

test("kit-self-test kit-guards mirror: check before expose (#041)", () => {
  const src = readFileSync(
    join(root, ".github/workflows/kit-self-test.yml"),
    "utf8",
  );
  // Restrict to the kit-guards step block that mirrors generated CI
  const start = src.indexOf("kit-guards — miroir");
  assert.ok(start >= 0, "kit-guards step missing");
  const block = src.slice(start, start + 900);
  assertCheckBeforeExpose(block, "kit-self-test.yml kit-guards");
});
