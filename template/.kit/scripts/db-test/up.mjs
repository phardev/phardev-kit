#!/usr/bin/env node
/**
 * Start disposable Postgres (fsync off, tmpfs) + migrate + base modèle.
 * Password: PHARDEV_DB_TEST_PASSWORD or crypto-random (KIT-0012).
 */
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { bootstrapDisposableDb } from "./bootstrap.mjs";
import {
  composeDbTestEnv,
  getComposeFile,
  getDbPort,
  getDbTestContainerName,
  getProjectRoot,
} from "./env.mjs";
import { ensureModelDatabase } from "./model.mjs";
import {
  checkDbTestPortConflict,
  formatPortConflictMessage,
  findContainersPublishingPort,
} from "./port-conflict.mjs";

export async function runDbTestUp() {
  const env = composeDbTestEnv();
  const port = env.PHARDEV_DB_TEST_PORT;
  const container = env.PHARDEV_DB_TEST_CONTAINER;

  const before = checkDbTestPortConflict(port, container);
  if (before) {
    console.error(before);
    process.exit(1);
  }

  const up = spawnSync(
    "docker",
    ["compose", "-f", getComposeFile(), "up", "-d", "--wait"],
    {
      cwd: getProjectRoot(),
      encoding: "utf8",
      env,
    },
  );

  if (up.status !== 0) {
    const dockerPs = spawnSync(
      "docker",
      ["ps", "--format", "{{.Names}}\t{{.Ports}}"],
      { encoding: "utf8" },
    );
    const holders = findContainersPublishingPort(
      dockerPs.stdout || "",
      port,
    ).filter((name) => name !== container);
    if (holders.length > 0) {
      console.error(
        formatPortConflictMessage({
          port,
          holders,
          wantedContainer: container,
        }),
      );
    }
    console.error((up.stderr || up.stdout || "compose up failed").trim());
    process.exit(up.status ?? 1);
  }

  console.log(
    `db:test:up — container ${getDbTestContainerName()} :${getDbPort()} ready, applying bootstrap…`,
  );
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
