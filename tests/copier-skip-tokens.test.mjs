/**
 * #88 — Copier must not overwrite project tokens CSS on update.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = join(fileURLToPath(new URL("..", import.meta.url)));
const copierYml = readFileSync(join(repoRoot, "copier.yml"), "utf8");

test("copier.yml _skip_if_exists covers tokens.css and generated-tokens.css", () => {
  assert.match(copierYml, /_skip_if_exists:/);
  assert.match(
    copierYml,
    /packages\/ui\/src\/css\/tokens\.css/,
  );
  assert.match(
    copierYml,
    /packages\/ui\/src\/project\/generated-tokens\.css/,
  );

  const skipBlock = copierYml.slice(copierYml.indexOf("_skip_if_exists:"));
  const nextKey = skipBlock.search(/\n[a-zA-Z_]/);
  const block =
    nextKey === -1 ? skipBlock : skipBlock.slice(0, nextKey);
  assert.match(block, /tokens\.css/);
  assert.match(block, /generated-tokens\.css/);
});
