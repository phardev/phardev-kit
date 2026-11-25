/**
 * #95 — a failing apps/<name>/src/*.unit.test.ts makes the ci:local Vitest selection fail.
 * Simulates selection (appsFromPaths + same vitest args), not the full ci:local suite.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { appsFromPaths } from "../../template/.kit/scripts/ci/ci-local-report.mjs";

const repoRoot = join(fileURLToPath(new URL("../..", import.meta.url)));
const require = createRequire(join(repoRoot, "package.json"));

test("appsFromPaths + vitest on failing app unit → exit ≠ 0 (ci:local selection)", () => {
  assert.deepEqual(appsFromPaths(["apps/web/src/x.ts"]), ["web"]);

  const dir = mkdtempSync(join(tmpdir(), "kit-95-app-unit-"));
  try {
    mkdirSync(join(dir, "apps/web/src"), { recursive: true });
    writeFileSync(
      join(dir, "apps/web/src/boom.unit.test.ts"),
      [
        'import { expect, test } from "vitest";',
        'test("fails on purpose", () => {',
        "  expect(1).toBe(2);",
        "});",
        "",
      ].join("\n"),
      "utf8",
    );
    writeFileSync(
      join(dir, "vitest.unit.config.ts"),
      [
        'import { defineConfig } from "vitest/config";',
        "export default defineConfig({",
        "  test: {",
        '    name: "unit",',
        '    include: ["apps/*/src/**/*.unit.test.ts"],',
        '    environment: "node",',
        "  },",
        "});",
        "",
      ].join("\n"),
      "utf8",
    );

    const apps = appsFromPaths(["apps/web/src/boom.unit.test.ts"]);
    const targets = apps.map((a) => `apps/${a}/src`);
    const vitestPkg = dirname(require.resolve("vitest/package.json"));
    const vitestCli = join(vitestPkg, "vitest.mjs");

    const result = spawnSync(
      process.execPath,
      [
        vitestCli,
        "run",
        "--config",
        join(dir, "vitest.unit.config.ts"),
        "--root",
        dir,
        "--maxWorkers=1",
        ...targets,
      ],
      {
        cwd: dir,
        encoding: "utf8",
        env: { ...process.env, NODE_PATH: join(repoRoot, "node_modules") },
      },
    );

    assert.notEqual(
      result.status,
      0,
      `expected vitest failure, got ${result.status}\n${result.stdout}\n${result.stderr}`,
    );
    assert.match(
      `${result.stdout}${result.stderr}`,
      /fails on purpose|AssertionError|toBe/i,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
