import assert from "node:assert/strict";
import { test } from "node:test";
import {
  GITHUB_ACTIONS_INTEGRATION_ID,
  REQUIRED_CHECKS,
  buildProdEnvPayload,
  buildRulesetPayload,
  parseRevueOkLogins,
  resolveProdReviewers,
} from "../../template/.kit/scripts/ci/github-repo-bootstrap.mjs";

test("ruleset épingle integration_id GitHub Actions (15368)", () => {
  assert.equal(GITHUB_ACTIONS_INTEGRATION_ID, 15368);
  const payload = buildRulesetPayload("dev", REQUIRED_CHECKS);
  const rule = payload.rules.find((r) => r.type === "required_status_checks");
  for (const c of rule.parameters.required_status_checks) {
    assert.equal(c.integration_id, 15368);
  }
});

test("prod reviewers : échec si aucun login résolu", () => {
  assert.throws(
    () =>
      resolveProdReviewers(["nobody-xyz"], () => {
        throw new Error("404");
      }),
    /aucun reviewer résolu/,
  );
  assert.throws(() => buildProdEnvPayload([]), /reviewers vides/);
});

test("parseRevueOkLogins défaut Victor", () => {
  assert.deepEqual(parseRevueOkLogins({}), ["Piamias-Victor"]);
  assert.deepEqual(parseRevueOkLogins({ REVUE_OK_LOGINS: "a, b" }), ["a", "b"]);
});
