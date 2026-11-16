#!/usr/bin/env node
/**
 * Start disposable Postgres (fsync off, tmpfs) + migrate + base modèle.
 * Password: PHARDEV_DB_TEST_PASSWORD or crypto-random (KIT-0012).
 */
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { bootstrapDisposableDb } from "./bootstrap.mjs";
import {
  POSTGRES_IMAGE,
  getComposeFile,
  getProjectRoot,
  resolveTestPassword,
} from "./env.mjs";
import { ensureModelDatabase } from "./model.mjs";

export async function runDbTestUp() {
  const password = resolveTestPassword();

  const up = spawnSync(
    "docker",
    ["compose", "-f", getComposeFile(), "up", "-d", "--wait"],
    {
      cwd: getProjectRoot(),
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
  await bootstrapDisposableDb();
  const model = await ensureModelDatabase();
  if (model.seedApplied) {
    console.log("db:test:up — model seed applied before TEMPLATE snapshot");
  }
  console.log(
    `db:test:up — ready (model=${model.name}, created=${model.created})`,
  );
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === entry) {
  runDbTestUp().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
