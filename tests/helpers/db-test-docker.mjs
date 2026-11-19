import { spawnSync } from "node:child_process";
import { getComposeFile, repoRoot } from "../../scripts/db-test-env.mjs";
import { getActiveDbName } from "./db-test-active.mjs";

export function dockerDbRunning() {
  const result = spawnSync(
    "docker",
    ["compose", "-f", getComposeFile(), "ps", "-q", "db-test"],
    { cwd: repoRoot, encoding: "utf8" },
  );
  return result.status === 0 && Boolean(result.stdout?.trim());
}

/** @param {string} sqlText */
export function psqlSuperDocker(sqlText) {
  const result = spawnSync(
    "docker",
    [
      "compose", "-f", getComposeFile(), "exec", "-T", "db-test",
      "psql", "-v", "ON_ERROR_STOP=1", "-q",
      "-U", "postgres", "-d", getActiveDbName(), "-t", "-A",
    ],
    {
      cwd: repoRoot,
      encoding: "utf8",
      input: sqlText,
      env: process.env,
    },
  );
  if (result.status !== 0) {
    throw new Error((result.stderr || result.stdout || "psql failed").trim());
  }
  return (result.stdout || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) =>
        line &&
        !/^(SET|CREATE|INSERT|UPDATE|DELETE|GRANT|ALTER|DROP|TRUNCATE)\b/.test(
          line,
        ),
    )
    .join("\n");
}
