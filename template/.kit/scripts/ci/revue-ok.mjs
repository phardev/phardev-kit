#!/usr/bin/env node
/**
 * Check revue-ok (option B) : succès seulement si le label « revue-ok »
 * a été ajouté par un login autorisé (REVUE_OK_LOGINS, défaut Piamias-Victor).
 *
 * Si require_revue_ok=false → succès explicite (pas de skip de job).
 * Sur synchronize, le workflow retire le label avant d'appeler ce script.
 */
import { spawnSync } from "node:child_process";
import { REVUE_OK_LABEL } from "./risk.mjs";

/** @param {string[]} args */
function ghJson(args) {
  const r = spawnSync("gh", ["api", ...args], { encoding: "utf8" });
  if (r.status !== 0) {
    throw new Error(r.stderr || r.stdout || "gh api failed");
  }
  return JSON.parse(r.stdout || "null");
}

function allowedLogins() {
  const raw = process.env.REVUE_OK_LOGINS || "Piamias-Victor";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

/**
 * @param {string} repo
 * @param {number} pr
 */
export function findRevueOkAdder(repo, pr) {
  // Issue timeline / events for labeled
  const events = ghJson([
    `repos/${repo}/issues/${pr}/events?per_page=100`,
  ]);
  /** @type {{ login: string, at: string } | null} */
  let last = null;
  for (const ev of events ?? []) {
    if (ev.event !== "labeled") continue;
    if (ev.label?.name !== REVUE_OK_LABEL) continue;
    last = { login: ev.actor?.login ?? "", at: ev.created_at };
  }
  return last;
}

function main() {
  const require = process.env.REQUIRE_REVUE_OK === "1";
  if (!require) {
    console.log("revue-ok — non requis pour cette PR (succès explicite)");
    process.exit(0);
  }

  const repo = process.env.RISK_REPO;
  const pr = Number(process.env.RISK_PR);
  if (!repo || !pr) {
    console.error("revue-ok — RISK_REPO / RISK_PR requis");
    process.exit(1);
  }

  const meta = ghJson([`repos/${repo}/issues/${pr}`]);
  const labels = (meta.labels ?? []).map((/** @type {{ name: string }} */ l) => l.name);
  if (!labels.includes(REVUE_OK_LABEL)) {
    console.error(
      "revue-ok — label absent. Victor doit ajouter « revue-ok » après pr-review.",
    );
    process.exit(1);
  }

  const adder = findRevueOkAdder(repo, pr);
  const allowed = allowedLogins();
  if (!adder || !allowed.has(adder.login)) {
    console.error(
      `revue-ok — label présent mais auteur non autorisé (${adder?.login ?? "inconnu"}). Autorisés : ${[...allowed].join(", ")}`,
    );
    process.exit(1);
  }
  console.log(`revue-ok — OK (ajouté par ${adder.login} à ${adder.at})`);
}

if (process.argv[1]?.endsWith("revue-ok.mjs")) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
