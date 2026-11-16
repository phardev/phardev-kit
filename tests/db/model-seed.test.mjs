import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { applyModelSeed } from "../../template/.kit/scripts/db-test/seed-model.mjs";

test("empty modelSeed is a no-op", async () => {
  const result = await applyModelSeed({ seedPath: "" });
  assert.equal(result.applied, false);
  assert.equal(result.reason, "empty-seed");
});

test("model seed script runs once against DATABASE_URL", async () => {
  const marker = join(tmpdir(), `phardev-seed-${process.pid}.txt`);
  rmSync(marker, { force: true });
  process.env.PHARDEV_SEED_MARKER = marker;

  const result = await applyModelSeed({
    seedPath: "tests/fixtures/db/model-seed-marker.mjs",
  });
  assert.equal(result.applied, true);
  assert.equal(result.seed, "tests/fixtures/db/model-seed-marker.mjs");
  assert.ok(existsSync(marker));
  assert.match(readFileSync(marker, "utf8"), /^seeded:postgres:\/\//);
  rmSync(marker, { force: true });
});
