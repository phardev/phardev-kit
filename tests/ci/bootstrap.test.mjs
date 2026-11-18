import assert from "node:assert/strict";
import { test } from "node:test";
import {
  REQUIRED_CHECKS,
  buildRulesetPayload,
} from "../../template/.kit/scripts/ci/github-repo-bootstrap.mjs";

test("ruleset inclut visual et revue-ok", () => {
  assert.ok(REQUIRED_CHECKS.includes("visual"));
  assert.ok(REQUIRED_CHECKS.includes("revue-ok"));
  const payload = buildRulesetPayload("dev", REQUIRED_CHECKS);
  const rule = payload.rules.find((r) => r.type === "required_status_checks");
  const contexts = rule.parameters.required_status_checks.map((c) => c.context);
  assert.ok(contexts.includes("visual"));
  assert.ok(contexts.includes("revue-ok"));
  assert.equal(rule.parameters.strict_required_status_checks_policy, true);
});
