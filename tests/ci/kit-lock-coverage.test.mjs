import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import {
  findKitLockCoverageGaps,
  KIT_COVERAGE_PREFIXES,
  KIT_COVERAGE_PROJECT_ALLOWLIST,
} from "../../template/.kit/scripts/kit-lock-coverage.mjs";
import {
  LOCKED_PREFIX_EXCLUDES,
  LOCKED_PREFIXES,
} from "../../scripts/build-kit-lock.mjs";

const io = { existsSync, readdirSync, join, relative };

test("préfixes build-kit-lock couvrent la politique kit-lock-coverage", () => {
  for (const p of KIT_COVERAGE_PREFIXES) {
    if (p === ".kit/") {
      assert.ok(
        LOCKED_PREFIXES.some((x) => x === ".kit/" || x.startsWith(".kit/")),
        ".kit/ doit être verrouillé",
      );
      continue;
    }
    assert.ok(
      LOCKED_PREFIXES.includes(p),
      `LOCKED_PREFIXES doit inclure ${p}`,
    );
  }
  for (const a of KIT_COVERAGE_PROJECT_ALLOWLIST) {
    if (a === ".kit/kit.lock") continue;
    assert.ok(
      LOCKED_PREFIX_EXCLUDES.includes(a),
      `LOCKED_PREFIX_EXCLUDES doit inclure ${a}`,
    );
  }
});

test("fichier auth hors lock → gap de couverture", () => {
  const root = mkdtempSync(join(tmpdir(), "kit-cov-"));
  try {
    const rel = "packages/auth/src/orphan.ts";
    mkdirSync(join(root, "packages/auth/src"), { recursive: true });
    writeFileSync(join(root, rel), "export const x = 1;\n");
    const gaps = findKitLockCoverageGaps(root, new Set(), io);
    assert.ok(gaps.includes(rel), `attendu ${rel} dans ${JSON.stringify(gaps)}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("packages/db/src/schema/ reste allowlist projet", () => {
  const root = mkdtempSync(join(tmpdir(), "kit-cov-schema-"));
  try {
    const rel = "packages/db/src/schema/big.ts";
    mkdirSync(join(root, "packages/db/src/schema"), { recursive: true });
    writeFileSync(join(root, rel), "export const x = 1;\n");
    const gaps = findKitLockCoverageGaps(root, new Set(), io);
    assert.equal(gaps.includes(rel), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("template actuel : aucun gap de couverture", async () => {
  const { readFileSync } = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  const { dirname, resolve } = await import("node:path");
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  const templateRoot = join(repoRoot, "template");
  const lock = JSON.parse(
    readFileSync(join(templateRoot, ".kit/kit.lock"), "utf8"),
  );
  const gaps = findKitLockCoverageGaps(templateRoot, lock.files, io);
  assert.deepEqual(gaps, [], `gaps inattendus: ${gaps.slice(0, 20).join(", ")}`);
});
