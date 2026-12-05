import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { applySync } from "../../template/.kit/scripts/db-test/env-sync-db-port-apply.mjs";
import { assertEnvPathInsideProject } from "../../template/.kit/scripts/db-test/env-sync-db-port.mjs";
import { rewritePostgresUrlPort } from "../../template/.kit/scripts/db-test/env-sync-db-port-url.mjs";

test("rewritePostgresUrlPort updates host port only", () => {
  assert.equal(
    rewritePostgresUrlPort("postgres://u:p@127.0.0.1:54330/db", "54902"),
    "postgres://u:p@127.0.0.1:54902/db",
  );
});

test("applySync rewrites URLs and PHARDEV_DB_TEST_*", () => {
  const { lines, changes } = applySync(
    [
      "DATABASE_URL=postgres://u:p@127.0.0.1:54330/app",
      "AUTH_DATABASE_URL=postgres://u:p@127.0.0.1:54330/auth",
      "OTHER=1",
    ],
    "54902",
    "alpha-db-test",
  );
  assert.match(lines[0], /:54902\//);
  assert.match(lines[1], /:54902\//);
  assert.ok(changes.some((c) => c.includes("PHARDEV_DB_TEST_PORT")));
  assert.ok(changes.some((c) => c.includes("PHARDEV_DB_TEST_CONTAINER")));
});

test("assertEnvPathInsideProject refuses symlink outside checkout (#031)", () => {
  const outer = mkdtempSync(join(tmpdir(), "env-sync-outer-"));
  const project = mkdtempSync(join(tmpdir(), "env-sync-proj-"));
  try {
    const foreignEnv = join(outer, ".env");
    writeFileSync(foreignEnv, "FOO=1\n", "utf8");
    const link = join(project, ".env");
    symlinkSync(foreignEnv, link);
    const err = assertEnvPathInsideProject(project, link);
    assert.ok(err);
    assert.match(err, /refuse|hors/);
  } finally {
    rmSync(outer, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
});

test("assertEnvPathInsideProject accepts file inside checkout", () => {
  const project = mkdtempSync(join(tmpdir(), "env-sync-ok-"));
  try {
    mkdirSync(join(project, "apps/web"), { recursive: true });
    const env = join(project, ".env");
    writeFileSync(env, "FOO=1\n", "utf8");
    assert.equal(assertEnvPathInsideProject(project, env), null);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
