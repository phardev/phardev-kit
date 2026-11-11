#!/usr/bin/env node
/**
 * Start disposable Postgres 17 on port 54329, then bootstrap roles/schemas/logins.
 * Password: PHARDEV_DB_TEST_PASSWORD if set, else crypto-random for this process
 * (never logged, never written to a file — KIT-0012).
 */
import { spawnSync } from "node:child_process";
import { bootstrapDisposableDb } from "./db-test-bootstrap.mjs";
import {
  composeFile,
  POSTGRES_IMAGE,
  repoRoot,
  resolveTestPassword,
} from "./db-test-env.mjs";

const password = resolveTestPassword();

const up = spawnSync(
  "docker",
  ["compose", "-f", composeFile, "up", "-d", "--wait"],
  {
    cwd: repoRoot,
    encoding: "utf8",
    env: {
      ...process.env,
      PHARDEV_DB_TEST_PASSWORD: password,
      POSTGRES_IMAGE,
    },
  },
);

if (up.status !== 0) {
  console.error((up.stderr || up.stdout || "compose up failed").trim());
  process.exit(up.status ?? 1);
}

console.log("db:test:up — container ready, applying bootstrap…");
try {
  await bootstrapDisposableDb();
  console.log("db:test:up — ready (postgres://…@127.0.0.1:54329/phardev_kit_test)");
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
