import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot } from "../../scripts/db-test-env.mjs";

test("CI workflow does not hardcode PHARDEV_DB_TEST_PASSWORD", () => {
  const yml = readFileSync(
    join(repoRoot, ".github/workflows/kit-self-test.yml"),
    "utf8",
  );
  assert.match(yml, /openssl rand/);
  assert.equal(
    /PHARDEV_DB_TEST_PASSWORD:\s*["'][^$\n]/.test(yml),
    false,
    "PHARDEV_DB_TEST_PASSWORD must not be a hardcoded quoted literal",
  );
});

test("Postgres image is pinned with minor + digest locally and in scripts", () => {
  const compose = readFileSync(
    join(repoRoot, "docker-compose.db-test.yml"),
    "utf8",
  );
  const imageMod = readFileSync(
    join(repoRoot, "scripts/postgres-image.mjs"),
    "utf8",
  );
  assert.match(compose, /postgres:17\.\d+@sha256:[a-f0-9]{64}/);
  assert.match(imageMod, /postgres:17\.\d+@sha256:[a-f0-9]{64}/);
});
