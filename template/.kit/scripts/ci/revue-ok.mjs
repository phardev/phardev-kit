#!/usr/bin/env node
/**
 * Check revue-ok (option B) : succès seulement si le label « revue-ok »
 * a été ajouté par un login autorisé (REVUE_OK_LOGINS, défaut Piamias-Victor).
 *
 * Requis si require_revue_ok=1 OU label captures-diff (quel que soit le niveau).
 * Sur synchronize, le workflow retire le label avant d'appeler ce script.
 */
import { spawnSync } from "node:child_process";
import { CAPTURES_DIFF_LABEL, REVUE_OK_LABEL } from "./risk.mjs";
import { isRevueOkRequired } from "./governance-policy.mjs";
import { visualCheckFailed } from "./risk-from-api.mjs";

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
 * Parcourt **toutes** les pages d'events et retourne le **dernier**
 * ajout du label `revue-ok` (ordre chronologique API).
 *
 * @param {string} repo
 * @param {number} pr
 * @param {{
 *   fetchEventsPage?: (repo: string, pr: number, page: number) => unknown[],
 * }} [opts]
 * @returns {{ login: string, at: string } | null}
 */
export function findRevueOkAdder(repo, pr, opts = {}) {
  const fetchEventsPage =
    opts.fetchEventsPage ??
    ((r, p, page) => {
      const data = ghJson([
        `repos/${r}/issues/${p}/events?per_page=100&page=${page}`,
      ]);
      return Array.isArray(data) ? data : [];
    });

  /** @type {{ login: string, at: string } | null} */
  let last = null;
  let page = 1;
  for (;;) {
    const events = fetchEventsPage(repo, pr, page);
    if (!Array.isArray(events) || events.length === 0) break;
    for (const ev of events) {
      if (ev.event !== "labeled") continue;
      if (ev.label?.name !== REVUE_OK_LABEL) continue;
      last = { login: ev.actor?.login ?? "", at: ev.created_at };
    }
    if (events.length < 100) break;
    page += 1;
  }
  return last;
}

function main() {
  const repo = process.env.RISK_REPO;
  const pr = Number(process.env.RISK_PR);
  if (!repo || !pr) {
    console.error("revue-ok — RISK_REPO / RISK_PR requis");
    process.exit(1);
  }

  const meta = ghJson([`repos/${repo}/issues/${pr}`]);
  const labels = (meta.labels ?? []).map(
    (/** @type {{ name: string }} */ l) => l.name,
  );
  const headSha = process.env.RISK_HEAD_SHA || "";
  const capturesDiff =
    labels.includes(CAPTURES_DIFF_LABEL) ||
    (headSha ? visualCheckFailed(repo, headSha) : false) ||
    process.env.RISK_CAPTURES_DIFF === "1";

  const riskFlag = {
    requireRevueOk: process.env.REQUIRE_REVUE_OK === "1",
  };
  const required = isRevueOkRequired(riskFlag, capturesDiff);

  if (!required) {
    console.log("revue-ok — non requis pour cette PR (succès explicite)");
    process.exit(0);
  }

  if (capturesDiff) {
    console.log(
      "revue-ok — captures-diff détecté → relecture Victor obligatoire",
    );
  }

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
