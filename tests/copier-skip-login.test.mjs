/**
 * #106 / 025 — Copier must not overwrite a project's custom login view.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = join(fileURLToPath(new URL("..", import.meta.url)));
const copierYml = readFileSync(join(repoRoot, "copier.yml"), "utf8");
const loginReadme = readFileSync(
  join(repoRoot, "template/apps/web/src/app/login/README.md"),
  "utf8",
);

function skipIfExistsBlock() {
  const start = copierYml.indexOf("_skip_if_exists:");
  assert.ok(start >= 0, "missing _skip_if_exists");
  const skipBlock = copierYml.slice(start);
  const nextKey = skipBlock.search(/\n[a-zA-Z_]/);
  return nextKey === -1 ? skipBlock : skipBlock.slice(0, nextKey);
}

test("copier.yml _skip_if_exists covers login page + form gabarit (#106 / 025)", () => {
  const block = skipIfExistsBlock();
  assert.match(block, /apps\/web\/src\/app\/login\/page\.tsx/);
  assert.match(block, /apps\/web\/src\/app\/login\/login-form\.tsx/);
  assert.match(block, /apps\/web\/src\/app\/login\/login-form-submit\.ts/);
  assert.match(
    block,
    /apps\/web\/src\/app\/login\/login-form-submit\.unit\.test\.ts/,
  );
});

test("login README documents gabarit vs project view (#106 / 025)", () => {
  assert.match(loginReadme, /_skip_if_exists/);
  assert.match(loginReadme, /LoginView|vue projet/i);
  assert.match(loginReadme, /knip/i);
});
