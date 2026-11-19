import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import {
  checkGuardrails,
  findWeakenedGuardrails,
} from "../../template/.kit/scripts/ci/guardrails.mjs";

test("détecte @ts-ignore ajouté", () => {
  const diff = [
    "+++ b/apps/web/src/foo.ts",
    "+ // @ts-ignore",
    "+ const x = 1;",
  ].join("\n");
  const hits = findWeakenedGuardrails(diff);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].id, "@ts-ignore");
});

test("passe si justifié dans le corps de PR", () => {
  const diff = [
    "+++ b/apps/web/src/foo.ts",
    "+ // @ts-ignore",
  ].join("\n");
  const body = [
    "## Justification garde-fous",
    "- `apps/web/src/foo.ts:@ts-ignore` — proto",
  ].join("\n");
  const { missing } = checkGuardrails(diff, body);
  assert.equal(missing.length, 0);
});

test("échoue sans justification", () => {
  const diff = ["+++ b/x.ts", "+ foo.skip("].join("\n");
  const { missing } = checkGuardrails(diff, "");
  assert.ok(missing.length >= 1);
});

test("GUARDRAILS_DIFF_FILE accepte un diff de plusieurs Mo (pas ARG_MAX)", () => {
  const dir = mkdtempSync(join(tmpdir(), "guardrails-big-"));
  const diffPath = join(dir, "big.diff");
  try {
    // ~3 MiB de patch inoffensif (lignes + sans motifs garde-fous)
    const line = `+ const n = ${"x".repeat(40)};\n`;
    const chunk = "+++ b/apps/web/src/bulk.ts\n" + line.repeat(60_000);
    assert.ok(Buffer.byteLength(chunk, "utf8") > 2 * 1024 * 1024);
    writeFileSync(diffPath, chunk);
    const script = join(
      process.cwd(),
      "template/.kit/scripts/ci/guardrails.mjs",
    );
    const r = spawnSync(process.execPath, [script], {
      env: {
        ...process.env,
        GUARDRAILS_DIFF_FILE: diffPath,
        GUARDRAILS_PR_BODY: "",
      },
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
    });
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.match(r.stdout, /aucun affaiblissement/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
