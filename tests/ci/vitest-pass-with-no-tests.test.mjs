import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

test("vitest.unit.config.ts sets passWithNoTests (#036)", () => {
  const src = readFileSync(
    join(root, "template/vitest.unit.config.ts"),
    "utf8",
  );
  assert.match(src, /passWithNoTests\s*:\s*true/);
});

test("apps/worker depends on @repo/core and includes kit.config (#033)", () => {
  const pkg = JSON.parse(
    readFileSync(join(root, "template/apps/worker/package.json"), "utf8"),
  );
  assert.equal(pkg.dependencies["@repo/core"], "workspace:*");
  const ts = readFileSync(
    join(root, "template/apps/worker/tsconfig.json"),
    "utf8",
  );
  assert.match(ts, /kit\.config\.ts/);
  assert.doesNotMatch(ts, /"rootDir"/);
});
