#!/usr/bin/env node
/**
 * Interprète le résultat d'un `semgrep scan` selon la doc CLI :
 * - 0 : scan terminé (propre, ou findings sans `--error`)
 * - 1 : findings (avec `--error`)
 * - autre : plantage (règles invalides, config, crash moteur, …)
 *
 * En plus : absence du fichier `--json-output` = plantage (ex. téléchargement
 * des règles échoué sans résultat écrit) → pas de faux vert.
 *
 * Policy job security : findings (1) et plantage font échouer l'étape.
 * Seul exit 0 + fichier présent = success.
 *
 * @param {{ exitCode: number, resultsFileExists: boolean }} input
 * @returns {{ ok: boolean, kind: "clean" | "findings" | "crash", detail?: string }}
 */
export function evaluateSemgrepRun({ exitCode, resultsFileExists }) {
  if (!resultsFileExists) {
    return { ok: false, kind: "crash", detail: "missing-results" };
  }
  if (exitCode === 0) {
    return { ok: true, kind: "clean" };
  }
  if (exitCode === 1) {
    return { ok: false, kind: "findings" };
  }
  return { ok: false, kind: "crash", detail: `exit-${exitCode}` };
}

function main() {
  const exitCode = Number(process.env.SEMGREP_EXIT_CODE ?? "");
  const resultsFileExists = process.env.SEMGREP_RESULTS_EXISTS === "1";
  if (!Number.isInteger(exitCode)) {
    console.error("SEMGREP_EXIT_CODE (entier) requis");
    process.exit(2);
  }
  const result = evaluateSemgrepRun({ exitCode, resultsFileExists });
  console.log(JSON.stringify(result));
  process.exit(result.ok ? 0 : 1);
}

if (process.argv[1]?.endsWith("semgrep-outcome.mjs")) {
  main();
}
