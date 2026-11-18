import assert from "node:assert/strict";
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
