import assert from "node:assert/strict";
import { test } from "node:test";
import { findEvalOnEnv } from "../../template/.kit/scripts/ci/shell-eval.mjs";

test("détecte eval sur $VAR", () => {
  const hits = findEvalOnEnv('eval "$CMD"\n', "scripts/x.sh");
  assert.ok(hits.length >= 1);
});

test("ignore commentaires", () => {
  const hits = findEvalOnEnv('# eval "$CMD"\necho ok\n', "scripts/x.sh");
  assert.equal(hits.length, 0);
});
