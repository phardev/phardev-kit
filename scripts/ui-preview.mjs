#!/usr/bin/env node
/**
 * Local UI preview for Lot 9 / packages/ui (Victor runs this — agents must not).
 *
 * 1. Copier-generate a throwaway web project from the current HEAD
 * 2. Write apps/web/.env.local with random secrets (never logged)
 * 3. Start disposable Postgres + apply kit migrations (db:test:up)
 * 4. Run apps/web `next dev` in the foreground; print /ui-lab URL
 * 5. On Ctrl+C / exit: stop Next, stop container, delete the temp tree
 *
 * Flags:
 *   --prepare-only  Stop after step 3 (install + env + DB), then clean up.
 *                   Used to smoke-test setup without starting the server.
 */
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  LOGIN,
  connectionUrl,
  repoRoot,
  resolveTestPassword,
} from "./db-test-env.mjs";

const PREPARE_ONLY = process.argv.includes("--prepare-only");
const UI_LAB_URL = "http://localhost:3000/ui-lab";
const DEV_ORIGIN = "http://localhost:3000";

/** @type {string | null} */
let workdir = null;
/** @type {import("node:child_process").ChildProcess | null} */
let nextChild = null;
let cleaned = false;

/**
 * @param {string} label
 * @param {string} cmd
 * @param {string[]} args
 * @param {string} [cwd]
 */
function run(label, cmd, args, cwd = repoRoot) {
  console.log(`\n==> [${label}] ${cmd} ${args.join(" ")}`);
  const result = spawnSync(cmd, args, {
    cwd,
    encoding: "utf8",
    env: process.env,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error(`${label} failed with exit ${result.status}`);
  }
}

/** @param {Record<string, string>} vars */
function envFileBody(vars) {
  return (
    Object.entries(vars)
      .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
      .join("\n") + "\n"
  );
}

/** @param {string} projectRoot */
function writeDevEnvLocal(projectRoot) {
  const webDir = join(projectRoot, "apps/web");
  if (!existsSync(webDir)) {
    throw new Error(`generated project missing apps/web at ${webDir}`);
  }
  const secret = randomBytes(32).toString("base64url");
  const fieldKey = randomBytes(32).toString("base64");
  const path = join(webDir, ".env.local");
  writeFileSync(
    path,
    envFileBody({
      DATABASE_URL: connectionUrl(LOGIN.app),
      AUTH_DATABASE_URL: connectionUrl(LOGIN.auth),
      WEB_APP_URL: DEV_ORIGIN,
      BETTER_AUTH_URL: DEV_ORIGIN,
      BETTER_AUTH_TRUSTED_ORIGINS: DEV_ORIGIN,
      BETTER_AUTH_SECRET: secret,
      AUTH_FIELD_ENCRYPTION_KEY: fieldKey,
    }),
    { mode: 0o600 },
  );
  return path;
}

async function cleanup(reason = "cleanup") {
  if (cleaned) return;
  cleaned = true;
  console.log(`\nui:preview — ${reason}`);

  if (nextChild && !nextChild.killed) {
    nextChild.kill("SIGTERM");
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 5_000);
      nextChild?.once("exit", () => {
        clearTimeout(timer);
        resolve(undefined);
      });
    });
    nextChild = null;
  }

  const down = spawnSync("pnpm", ["db:test:down"], {
    cwd: repoRoot,
    encoding: "utf8",
    env: process.env,
    stdio: "inherit",
  });
  if (down.status !== 0) {
    console.error("ui:preview — db:test:down failed (continuing cleanup)");
  }

  if (workdir && existsSync(workdir)) {
    rmSync(workdir, { recursive: true, force: true });
    console.log(`ui:preview — removed ${workdir}`);
  }
  workdir = null;
}

function onSignal(signal) {
  cleanup(`signal ${signal}`)
    .then(() => process.exit(signal === "SIGINT" ? 130 : 143))
    .catch(() => process.exit(1));
}

process.on("SIGINT", () => onSignal("SIGINT"));
process.on("SIGTERM", () => onSignal("SIGTERM"));

async function main() {
  resolveTestPassword();

  workdir = mkdtempSync(join(tmpdir(), "phardev-kit-ui-preview-"));
  const projectRoot = join(workdir, "web-client");
  console.log(`ui:preview — workdir ${workdir}`);

  run("copier", "copier", [
    "copy",
    repoRoot,
    projectRoot,
    "--vcs-ref",
    "HEAD",
    "--defaults",
    "--data",
    "project_name=kit-ui-preview",
    "--data",
    "hosting=client",
    "--data",
    'apps=["web"]',
    "--data",
    "domain=localhost",
    "--data",
    "preset_site_public=false",
  ]);

  run("install", "pnpm", ["install"], projectRoot);

  const envPath = writeDevEnvLocal(projectRoot);
  console.log(
    `ui:preview — wrote ${envPath.replace(workdir, "<tmpdir>")} (secrets not logged)`,
  );

  // Fresh disposable DB so bootstrap SQL is re-applied (tmpfs volume).
  // Force-remove the named container after compose down — Compose can report
  // success while leaving a stopped container that blocks the next `up`.
  run("db:test:down", "pnpm", ["db:test:down"]);
  spawnSync("docker", ["rm", "-f", "phardev-kit-db-test"], {
    cwd: repoRoot,
    encoding: "utf8",
    env: process.env,
    stdio: "ignore",
  });
  run("db:test:up", "pnpm", ["db:test:up"]);

  if (PREPARE_ONLY) {
    console.log("ui:preview — prepare-only OK (steps 1–3)");
    await cleanup("prepare-only finished");
    return;
  }

  console.log("\n────────────────────────────────────────");
  console.log(`Ouvre : ${UI_LAB_URL}`);
  console.log("Ctrl+C pour arrêter (serveur + DB + dossier temp).");
  console.log("────────────────────────────────────────\n");

  nextChild = spawn(
    "pnpm",
    ["--filter", "@repo/web", "exec", "next", "dev", "-H", "localhost", "-p", "3000"],
    {
      cwd: projectRoot,
      env: process.env,
      stdio: "inherit",
    },
  );

  const code = await new Promise((resolve) => {
    nextChild?.once("exit", (exitCode, signal) => {
      resolve(signal ? 1 : (exitCode ?? 1));
    });
  });

  await cleanup("server exited");
  process.exitCode = code === 0 ? 0 : code;
}

main().catch(async (err) => {
  console.error(err instanceof Error ? err.message : err);
  await cleanup("error");
  process.exitCode = 1;
});
