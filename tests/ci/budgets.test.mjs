import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  checkBudgets,
  isKitBudgetExempt,
  parseBudgetExemptPrefixes,
} from "../../template/.kit/scripts/ci/budgets.mjs";

const BUDGETS = {
  maxFileLines: 100,
  maxFunctionLines: 50,
  maxCognitiveComplexity: 15,
  budgetExemptPrefixes: ["docs/reference/"],
};

test("exclut kit.lock + .kit/ + expositions skills (pas les préfixes packages/* hors lock)", () => {
  const locked = new Set([
    ".github/workflows/ci.yml",
    "packages/core/src/engine/parse.ts",
    "renovate.json",
  ]);
  assert.equal(isKitBudgetExempt(".github/workflows/ci.yml", locked), true);
  assert.equal(
    isKitBudgetExempt("packages/core/src/engine/parse.ts", locked),
    true,
  );
  assert.equal(isKitBudgetExempt("renovate.json", locked), true);
  assert.equal(isKitBudgetExempt(".kit/kit.lock", locked), true);
  assert.equal(isKitBudgetExempt(".kit/scripts/ci/budgets.mjs", locked), true);
  assert.equal(
    isKitBudgetExempt(".claude/skills/eas-workflows/scripts/fetch.js", locked),
    true,
  );
  assert.equal(
    isKitBudgetExempt(".cursor/skills/eas-workflows/scripts/fetch.js", locked),
    true,
  );

  // Code projet / packages hors lock → soumis aux budgets
  assert.equal(
    isKitBudgetExempt("packages/db/src/schema/big.ts", locked),
    false,
  );
  assert.equal(isKitBudgetExempt("packages/db/src/client.ts", locked), false);
  assert.equal(isKitBudgetExempt("packages/auth/src/index.ts", locked), false);
  assert.equal(
    isKitBudgetExempt("packages/integrations/src/timeout.ts", locked),
    false,
  );
  assert.equal(
    isKitBudgetExempt("packages/core/src/project/demo-ping.ts", locked),
    false,
  );
  assert.equal(isKitBudgetExempt("apps/web/src/env.ts", locked), false);
  assert.equal(
    isKitBudgetExempt("docs/reference/proto/app.js", locked),
    true,
    "docs/reference/ exempt by default (#034)",
  );
});

test("docs/reference/ 600 lignes → exempt (#034)", () => {
  const root = mkdtempSync(join(tmpdir(), "budgets-ref-"));
  const rel = "docs/reference/intake-2026-01-01/proto.js";
  const abs = join(root, rel);
  mkdirSync(join(root, "docs/reference/intake-2026-01-01"), { recursive: true });
  writeFileSync(
    abs,
    Array.from({ length: 600 }, (_, i) => `export const n${i} = ${i};`).join(
      "\n",
    ),
  );
  try {
    const violations = checkBudgets(BUDGETS, [abs], {
      root,
      lockedPaths: new Set(),
      budgetExemptPrefixes: ["docs/reference/"],
    });
    assert.equal(violations.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("fichier projet 600 lignes dans packages/db/src/schema/ → échec", () => {
  const root = mkdtempSync(join(tmpdir(), "budgets-schema-"));
  const rel = "packages/db/src/schema/big.ts";
  const abs = join(root, rel);
  mkdirSync(join(root, "packages/db/src/schema"), { recursive: true });
  writeFileSync(
    abs,
    Array.from({ length: 600 }, (_, i) => `export const n${i} = ${i};`).join(
      "\n",
    ),
  );
  try {
    const locked = new Set(["packages/core/src/engine/parse.ts"]);
    const violations = checkBudgets(BUDGETS, [abs], {
      root,
      lockedPaths: locked,
    });
    assert.ok(
      violations.some((v) => v.includes(rel) && v.includes("maxFileLines")),
      `attendu échec budgets sur ${rel}, got: ${JSON.stringify(violations)}`,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("parseBudgetExemptPrefixes lit kit.config (#034)", () => {
  const src = `
export const kitConfig = {
  maxFileLines: 100,
  budgetExemptPrefixes: ["docs/reference/", "tmp/scratch/"],
};
`;
  assert.deepEqual(parseBudgetExemptPrefixes(src), [
    "docs/reference/",
    "tmp/scratch/",
  ]);
});

test("fichier listé dans kit.lock 600 lignes → exempt", () => {
  const root = mkdtempSync(join(tmpdir(), "budgets-locked-"));
  const rel = "packages/core/src/engine/parse.ts";
  const abs = join(root, rel);
  mkdirSync(join(root, "packages/core/src/engine"), { recursive: true });
  writeFileSync(abs, `${"x\n".repeat(600)}export const x = 1;\n`);
  try {
    const violations = checkBudgets(BUDGETS, [abs], {
      root,
      lockedPaths: new Set([rel]),
    });
    assert.equal(violations.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
