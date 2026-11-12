#!/usr/bin/env node
/** Stop and remove the disposable db-test container. */
import { spawnSync } from "node:child_process";
import {
  composeFile,
  POSTGRES_IMAGE,
  repoRoot,
  resolveTestPassword,
} from "./db-test-env.mjs";

// Compose interpolates POSTGRES_PASSWORD even on down; ensure env is present
// without printing or persisting the value.
resolveTestPassword();

const result = spawnSync(
  "docker",
  ["compose", "-f", composeFile, "down", "--volumes", "--remove-orphans"],
  {
    cwd: repoRoot,
    encoding: "utf8",
    env: { ...process.env, POSTGRES_IMAGE },
  },
);

if (result.status !== 0) {
  console.error((result.stderr || result.stdout || "db:test:down failed").trim());
  process.exit(result.status ?? 1);
}

console.log("db:test:down — container stopped");
