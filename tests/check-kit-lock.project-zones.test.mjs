import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runCheckKitLock,
} from "./helpers/kit-lock-fixture.mjs";

const PROJECT_ZONE_FILES = [
  "packages/db/src/schema/__zone_probe__.ts",
  "packages/core/src/project/__zone_probe__.ts",
  "packages/integrations/src/adapters/__zone_probe__.ts",
  "packages/ui/src/project/__zone_probe__.tsx",
];

test("nouveau fichier dans chaque zone projet → check-kit-lock OK", () => {
  const dir = createProjectFixture();
  try {
    for (const rel of PROJECT_ZONE_FILES) {
      const abs = join(dir, rel);
      mkdirSync(dirname(abs), { recursive: true });
      writeFileSync(abs, "export const zoneProbe = 1;\n");
    }
    const result = runCheckKitLock(dir);
    assert.equal(
      result.status,
      0,
      `attendu OK, got ${result.status}\n${result.stderr}\n${result.stdout}`,
    );
    assert.match(result.stdout, /kit\.lock OK/);
  } finally {
    destroyProjectFixture(dir);
  }
});

test("modification d'un fichier du lock → échec fais une kit-proposal", () => {
  const dir = createProjectFixture();
  try {
    appendFileSync(join(dir, "packages/auth/src/index.ts"), "\nexport const tamper = 1;\n");
    const result = runCheckKitLock(dir);
    assert.notEqual(result.status, 0);
    const output = `${result.stdout}${result.stderr}`;
    assert.match(output, /fais une kit-proposal/);
    assert.match(output, /empreinte divergente/);
  } finally {
    destroyProjectFixture(dir);
  }
});

test("nouveau fichier sous packages/auth hors zone projet → échec", () => {
  const dir = createProjectFixture();
  try {
    const rel = "packages/auth/src/__orphan_probe__.ts";
    writeFileSync(join(dir, rel), "export const orphan = 1;\n");
    const result = runCheckKitLock(dir);
    assert.notEqual(result.status, 0);
    const output = `${result.stdout}${result.stderr}`;
    assert.match(output, /fais une kit-proposal/);
    assert.match(output, /__orphan_probe__/);
  } finally {
    destroyProjectFixture(dir);
  }
});
