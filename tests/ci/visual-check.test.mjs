import assert from "node:assert/strict";
import { test } from "node:test";
import {
  VISUAL_REVIEW_REASON,
  computeRisk,
  pathRequiresVisualReview,
} from "../../template/.kit/scripts/ci/risk.mjs";

test("chemin UI → revue-ok, pas d'automerge (validation visuelle Victor)", () => {
  const r = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
  });
  assert.equal(r.level, "green");
  assert.equal(r.visualReview, true);
  assert.equal(r.requireRevueOk, true);
  assert.equal(r.allowAutomerge, false);
  assert.ok(r.reasons.some((x) => x.includes(VISUAL_REVIEW_REASON)));
});

test("packages/ui → revue-ok", () => {
  const r = computeRisk({
    files: [{ path: "packages/ui/src/button.tsx" }],
  });
  assert.equal(r.requireRevueOk, true);
  assert.equal(r.allowAutomerge, false);
  assert.ok(pathRequiresVisualReview("packages/ui/src/button.tsx"));
});

test("docs seuls → pas de revue-ok, automerge possible", () => {
  const r = computeRisk({
    files: [{ path: "docs/recette/jalon.md", patch: "+ note\n" }],
  });
  assert.equal(r.level, "green");
  assert.equal(r.visualReview, false);
  assert.equal(r.requireRevueOk, false);
  assert.equal(r.allowAutomerge, true);
});
