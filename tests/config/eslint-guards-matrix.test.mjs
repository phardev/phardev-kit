/**
 * Non-regression: every security lint rule must fire in every intended zone.
 * Also asserts that no no-restricted-syntax block drops F-02 / sql.unsafe selectors
 * (flat config: a later block otherwise silently replaces an earlier one).
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { securitySyntaxSelectors } from "../../template/packages/config/eslint.config.js";
import { repoRoot, templateRoot } from "../helpers/core-test.mjs";

const configPath = join(templateRoot, "packages/config/eslint.config.js");
const fixtures = join(repoRoot, "eslint-fixtures");
const eslintBin = join(repoRoot, "node_modules/eslint/bin/eslint.js");

/** @param {string} file */
function runEslint(file) {
  return spawnSync(process.execPath, [eslintBin, "-c", configPath, file], {
    cwd: repoRoot,
    encoding: "utf8",
  });
}

/** @param {string} file @param {RegExp} pattern */
function assertLintFails(file, pattern) {
  const result = runEslint(file);
  const out = `${result.stdout}\n${result.stderr}`;
  assert.notEqual(result.status, 0, `${file} should fail lint:\n${out}`);
  assert.match(out, pattern, `${file} missing expected message:\n${out}`);
}

/** @param {string} value */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const appZones = ["apps/web", "apps/api", "apps/worker"];
const packageZones = ["packages/core"];
const allZones = [...appZones, ...packageZones];

for (const zone of allZones) {
  test(`lint fails on VerifiedSession cast in ${zone}`, () => {
    assertLintFails(
      join(fixtures, zone, "src/cast-verified-session.ts"),
      /VerifiedSession/,
    );
  });

  test(`lint fails on test-session import in ${zone}`, () => {
    assertLintFails(
      join(fixtures, zone, "src/import-test-session.ts"),
      /test-session|createTestSession|test-only/i,
    );
  });

  test(`lint fails on sql.unsafe / sql.raw in ${zone}`, () => {
    assertLintFails(
      join(fixtures, zone, "src/sql-unsafe.ts"),
      /sql\.unsafe|sql\.raw|parameterized/i,
    );
  });
}

for (const zone of appZones) {
  test(`lint fails on @repo/db import in ${zone}`, () => {
    assertLintFails(
      join(fixtures, zone, "src/import-db.ts"),
      /@repo\/db|KIT-0003/,
    );
  });
}

test("lint fails on hardcoded tokens in packages/ui (non-exception paths)", () => {
  assertLintFails(
    join(fixtures, "packages/ui/src/components/hardcoded-color.tsx"),
    /design tokens|KIT-0021/,
  );
});

test("lint fails on hardcoded tokens in apps/web", () => {
  assertLintFails(
    join(fixtures, "apps/web/src/hardcoded-color.tsx"),
    /design tokens|KIT-0021/,
  );
});

test("every no-restricted-syntax block keeps security selectors (no silent overwrite)", async () => {
  const mod = await import(`${pathToFileURL(configPath).href}?t=${Date.now()}`);
  const config = mod.default;
  assert.ok(Array.isArray(config), "eslint config must export an array");

  const requiredMessages = securitySyntaxSelectors.map((s) => s.message);
  assert.ok(requiredMessages.length >= 3, "security selectors present");

  let blocks = 0;
  for (const block of config) {
    const rule = block?.rules?.["no-restricted-syntax"];
    if (!rule || rule === "off" || rule === 0) continue;
    blocks += 1;
    assert.ok(
      Array.isArray(rule),
      "no-restricted-syntax must be an array option",
    );
    const messages = rule
      .slice(1)
      .map((entry) =>
        typeof entry === "object" && entry ? String(entry.message ?? "") : "",
      )
      .join("\n");
    for (const msg of requiredMessages) {
      assert.match(
        messages,
        new RegExp(escapeRegExp(msg)),
        `no-restricted-syntax block for files=${JSON.stringify(block.files)} dropped security selector: ${msg}`,
      );
    }
  }
  assert.ok(blocks >= 2, "expected at least base + UI/web syntax blocks");
});
