import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  isE2eEnabled,
  parseE2eEnabledFromSource,
} from "../../template/.kit/scripts/e2e/resolve-enabled.mjs";

test("parseE2eEnabledFromSource defaults false when e2e block absent", () => {
  assert.equal(parseE2eEnabledFromSource("export const kitConfig = {};"), false);
});

test("parseE2eEnabledFromSource reads enabled true/false", () => {
  assert.equal(
    parseE2eEnabledFromSource(
      "export const kitConfig = { e2e: { enabled: true } };",
    ),
    true,
  );
  assert.equal(
    parseE2eEnabledFromSource(
      "export const kitConfig = {\n  e2e: {\n    enabled: false,\n  },\n};",
    ),
    false,
  );
});

test("isE2eEnabled reads kit.config.ts on disk (#83 / 005)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-e2e-"));
  writeFileSync(
    join(dir, "kit.config.ts"),
    `export const kitConfig = {\n  e2e: { enabled: false },\n};\n`,
  );
  assert.equal(await isE2eEnabled(dir), false);

  writeFileSync(
    join(dir, "kit.config.ts"),
    `export const kitConfig = {\n  e2e: { enabled: true },\n};\n`,
  );
  assert.equal(await isE2eEnabled(dir), true);
});
