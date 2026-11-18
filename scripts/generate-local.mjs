#!/usr/bin/env node
/**
 * Replay the CI "generate" job locally for one or more app/hosting combos.
 * Usage: node scripts/generate-local.mjs
 */
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repoRoot } from "./db-test-env.mjs";

/** Same password for db:test:up → integration → e2e (matches CI GITHUB_ENV). */
if (!process.env.PHARDEV_DB_TEST_PASSWORD) {
  process.env.PHARDEV_DB_TEST_PASSWORD = randomBytes(24).toString("base64url");
}

const combos = [
  {
    name: "web-client",
    project_name: "kit-test-web",
    hosting: "client",
    apps: '["web"]',
  },
  {
    name: "web-api-worker-phardev",
    project_name: "kit-test-full",
    hosting: "phardev",
    apps: '["web", "api", "worker"]',
  },
];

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

const base = mkdtempSync(join(tmpdir(), "phardev-kit-generate-"));
console.log(`generate-local — workdir ${base}`);

try {
  for (const combo of combos) {
    const out = join(base, combo.name);
    run(combo.name, "copier", [
      "copy",
      repoRoot,
      out,
      "--vcs-ref",
      "HEAD",
      "--defaults",
      "--data",
      `project_name=${combo.project_name}`,
      "--data",
      `hosting=${combo.hosting}`,
      "--data",
      `apps=${combo.apps}`,
      "--data",
      "domain=example.local",
      "--data",
      "preset_site_public=false",
    ]);

    run(`${combo.name}/install`, "pnpm", ["install"], out);
    run(`${combo.name}/lint`, "pnpm", ["lint"], out);
    run(`${combo.name}/typecheck`, "pnpm", ["typecheck"], out);
    run(`${combo.name}/check-kit-lock`, "pnpm", ["check-kit-lock"], out);
    run(
      `${combo.name}/check-integrations-docs`,
      "pnpm",
      ["check-integrations-docs"],
      out,
    );
    run(`${combo.name}/db:test:up`, "pnpm", ["db:test:up"], out);
    try {
      run(`${combo.name}/test:unit`, "pnpm", ["test:unit"], out);
      run(`${combo.name}/test:integration`, "pnpm", ["test:integration"], out);
      run(`${combo.name}/playwright-install`, "pnpm", ["exec", "playwright", "install", "chromium"], out);
      run(`${combo.name}/test:e2e:smoke`, "pnpm", ["test:e2e:smoke"], out);
    } finally {
      run(`${combo.name}/db:test:down`, "pnpm", ["db:test:down"], out);
    }
    console.log(`\nOK — ${combo.name}`);
  }
  console.log("\ngenerate-local — both combinations OK");
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  rmSync(base, { recursive: true, force: true });
}
