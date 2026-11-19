import assert from "node:assert/strict";
import { test } from "node:test";
import {
  REQUIRED_CHECKS,
  areReleaseActorsAllowed,
  buildRulesetPayload,
  detectOrgPlan,
  featuresForGithubPlan,
  isGithubPlanLimitationError,
  isLoginAllowed,
} from "../../template/.kit/scripts/ci/github-repo-bootstrap.mjs";

test("ruleset inclut revue-ok, pas visual", () => {
  assert.ok(!REQUIRED_CHECKS.includes("visual"));
  assert.ok(REQUIRED_CHECKS.includes("revue-ok"));
  assert.ok(REQUIRED_CHECKS.includes("e2e-smoke"));
  const payload = buildRulesetPayload("dev", REQUIRED_CHECKS);
  const rule = payload.rules.find((r) => r.type === "required_status_checks");
  const contexts = rule.parameters.required_status_checks.map((c) => c.context);
  assert.ok(!contexts.includes("visual"));
  assert.ok(contexts.includes("revue-ok"));
  assert.equal(rule.parameters.strict_required_status_checks_policy, true);
});

test("plan gratuit privé : pas de rulesets ni env protégé", () => {
  const f = featuresForGithubPlan("free", "private");
  assert.equal(f.applyRulesets, false);
  assert.equal(f.applyProtectedEnvironments, false);
  assert.match(f.reasonSkipped || "", /rulesets/);
  assert.match(f.reasonSkipped || "", /environnement protégé/);
});

test("plan team privé : rulesets + env protégé", () => {
  const f = featuresForGithubPlan("team", "private");
  assert.equal(f.applyRulesets, true);
  assert.equal(f.applyProtectedEnvironments, true);
  assert.equal(f.reasonSkipped, null);
});

test("plan free public : rulesets oui, env protégé non", () => {
  const f = featuresForGithubPlan("free", "public");
  assert.equal(f.applyRulesets, true);
  assert.equal(f.applyProtectedEnvironments, false);
});

test("isGithubPlanLimitationError détecte le message Team", () => {
  assert.equal(
    isGithubPlanLimitationError(
      new Error("Upgrade to GitHub Team or Enterprise to enable this feature."),
    ),
    true,
  );
  assert.equal(isGithubPlanLimitationError(new Error("network timeout")), false);
});

test("isLoginAllowed respecte REVUE_OK_LOGINS", () => {
  assert.equal(isLoginAllowed("Piamias-Victor", {}), true);
  assert.equal(isLoginAllowed("other", { REVUE_OK_LOGINS: "a, b" }), false);
  assert.equal(isLoginAllowed("a", { REVUE_OK_LOGINS: "a, b" }), true);
});

test("areReleaseActorsAllowed : actor ET triggering_actor requis", () => {
  const env = { REVUE_OK_LOGINS: "alice, bob" };
  assert.equal(areReleaseActorsAllowed("alice", "alice", env), true);
  assert.equal(areReleaseActorsAllowed("alice", "bob", env), true);
  assert.equal(areReleaseActorsAllowed("alice", "eve", env), false);
  assert.equal(areReleaseActorsAllowed("eve", "alice", env), false);
});

test("detectOrgPlan : erreur API → échec (pas de repli free)", () => {
  assert.throws(
    () =>
      detectOrgPlan("phardev", () => {
        throw new Error("HTTP 403");
      }),
    /fail-closed|impossible de lire le plan/,
  );
  assert.throws(
    () => detectOrgPlan("phardev", () => JSON.stringify({ login: "phardev" })),
    /plan org.*manquant|inattendu/,
  );
});
