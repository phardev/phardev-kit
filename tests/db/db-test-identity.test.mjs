import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  DB_TEST_PORT_MAX,
  DB_TEST_PORT_MIN,
  deriveCiLocalLockDirName,
  deriveDbTestContainerName,
  deriveDbTestPort,
} from "../../template/.kit/scripts/db-test/derive-identity.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");

test("two project names yield different ports and containers", () => {
  const a = "alpha-app";
  const b = "beta-app";
  assert.notEqual(deriveDbTestPort(a), deriveDbTestPort(b));
  assert.notEqual(
    deriveDbTestContainerName(a),
    deriveDbTestContainerName(b),
  );
  assert.notEqual(
    deriveCiLocalLockDirName(a),
    deriveCiLocalLockDirName(b),
  );
});

test("same project name is stable across calls", () => {
  const name = "kit-test-web";
  assert.equal(deriveDbTestPort(name), deriveDbTestPort(name));
  assert.equal(
    deriveDbTestContainerName(name),
    deriveDbTestContainerName(name),
  );
  assert.equal(deriveDbTestContainerName(name), "kit-test-web-db-test");
  assert.equal(
    deriveCiLocalLockDirName(name),
    "phardev-ci-local-kit-test-web.lock.d",
  );
});

test("derived port stays in 54331–54999", () => {
  for (const name of [
    "a",
    "gamma-app",
    "kit-test-full",
    "zzzzzzzzzzzzzzzzzzzz",
  ]) {
    const port = deriveDbTestPort(name);
    assert.ok(port >= DB_TEST_PORT_MIN && port <= DB_TEST_PORT_MAX, String(port));
  }
});

test("known fixture matches Copier sha256 formula", () => {
  // 54331 + parseInt(sha256("alpha-app")[:8], 16) % 669
  assert.equal(deriveDbTestPort("alpha-app"), 54902);
  assert.equal(deriveDbTestPort("beta-app"), 54375);
  assert.equal(deriveDbTestPort("gamma-app"), 54648);
});

test("rejects invalid slug", () => {
  assert.throws(() => deriveDbTestPort("Bad_Name"), /invalid project slug/);
  assert.throws(() => deriveDbTestContainerName(""), /invalid project slug/);
});

test("template compose uses env placeholders — not fixed shared container/port", () => {
  const compose = readFileSync(
    join(repoRoot, "template/docker-compose.db-test.yml"),
    "utf8",
  );
  assert.match(compose, /\$\{PHARDEV_DB_TEST_CONTAINER\}/);
  assert.match(compose, /\$\{PHARDEV_DB_TEST_PORT\}/);
  assert.doesNotMatch(compose, /phardev-project-db-test/);
  assert.doesNotMatch(compose, /"54330:5432"/);
});

test("copier.yml default formula uses sha256 of project_name", () => {
  const yml = readFileSync(join(repoRoot, "copier.yml"), "utf8");
  assert.match(yml, /db_test_port:/);
  assert.match(yml, /hash\('sha256'\)/);
  assert.match(yml, /54331/);
  assert.match(yml, /54999/);
});

test("e2e helpers use getDbPort — no local port formula", () => {
  const src = readFileSync(
    join(repoRoot, "template/e2e/helpers/env.ts"),
    "utf8",
  );
  assert.match(src, /getDbPort/);
  assert.doesNotMatch(src, /e2eDbPort/);
  assert.doesNotMatch(src, /54330/);
  assert.doesNotMatch(src, /deriveDbTestPort/);
});
