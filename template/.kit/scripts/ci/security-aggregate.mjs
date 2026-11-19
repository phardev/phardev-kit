#!/usr/bin/env node
/**
 * Agrège les outcomes des étapes security (gitleaks / osv / semgrep / shell).
 * Lit `steps.<id>.outcome` via env (pas `conclusion`) — continue-on-error.
 *
 * Env :
 *   OUTCOME_GITLEAKS, OUTCOME_OSV, OUTCOME_SEMGREP, OUTCOME_SHELL
 * Valeurs attendues : success | failure | skipped | cancelled
 */
export const SECURITY_STEP_ENV = [
  ["gitleaks", "OUTCOME_GITLEAKS"],
  ["osv", "OUTCOME_OSV"],
  ["semgrep", "OUTCOME_SEMGREP"],
  ["shell", "OUTCOME_SHELL"],
];

/**
 * @param {Record<string, string | undefined>} env
 * @returns {{ ok: boolean, report: string, failed: string[] }}
 */
export function aggregateSecurityOutcomes(env) {
  /** @type {string[]} */
  const failed = [];
  /** @type {string[]} */
  const lines = [];
  for (const [id, key] of SECURITY_STEP_ENV) {
    const outcome = (env[key] ?? "").trim() || "missing";
    lines.push(`${id}=${outcome}`);
    if (outcome !== "success") failed.push(id);
  }
  return {
    ok: failed.length === 0,
    report: lines.join(" "),
    failed,
  };
}

function main() {
  const { ok, report, failed } = aggregateSecurityOutcomes(process.env);
  console.log(report);
  if (!ok) {
    console.error(
      `security aggregate — échec: ${failed.join(", ")} (outcome ≠ success)`,
    );
    process.exit(1);
  }
  console.log("security aggregate — OK");
}

if (process.argv[1]?.endsWith("security-aggregate.mjs")) {
  main();
}
