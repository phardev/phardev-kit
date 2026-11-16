#!/usr/bin/env node
/** Stop and remove the disposable db-test container. */
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import {
  POSTGRES_IMAGE,
  getComposeFile,
  getProjectRoot,
  resolveTestPassword,
} from "./env.mjs";

export function runDbTestDown() {
  resolveTestPassword();

  const result = spawnSync(
    "docker",
    ["compose", "-f", getComposeFile(), "down", "--volumes", "--remove-orphans"],
    {
      cwd: getProjectRoot(),
      encoding: "utf8",
      env: { ...process.env, POSTGRES_IMAGE },
    },
  );

  if (result.status !== 0) {
    console.error(
      (result.stderr || result.stdout || "db:test:down failed").trim(),
    );
    process.exit(result.status ?? 1);
  }

  console.log("db:test:down — container stopped");
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === entry) {
  runDbTestDown();
}
