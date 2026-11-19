#!/usr/bin/env node
/**
 * Détecte les garde-fous affaiblis dans le diff (Lot 7).
 * Échec sauf si chaque occurrence a une justification dans le corps de PR
 * (section « ## Justification garde-fous » — voir docs/ci/guardrails.md).
 *
 * Entrées env :
 *   GUARDRAILS_DIFF_FILE — chemin vers un patch unifié (préféré en CI ; gros diffs)
 *   GUARDRAILS_DIFF — patch unifié inline (tests / petits diffs)
 *   GUARDRAILS_PR_BODY — corps de la PR
 */
import { readFileSync } from "node:fs";
import { parseGuardrailJustifications } from "./risk.mjs";

const PATTERNS = [
  { id: "@ts-ignore", re: /@ts-ignore\b/ },
  { id: "@ts-expect-error", re: /@ts-expect-error\b/ },
  { id: "eslint-disable", re: /eslint-disable(?:-next-line|-line)?\b/ },
  { id: ".skip", re: /\.(?:skip|only)\s*\(/ },
  { id: "kit.config-threshold", re: /\b(?:maxFileLines|maxFunctionLines|maxCognitiveComplexity|maxQueriesPerAction|defaultTimeoutMs|p95Margin)\s*:\s*\d+/ },
];

/**
 * @param {string} diff
 * @returns {{ path: string, id: string, line: string }[]}
 */
export function findWeakenedGuardrails(diff) {
  /** @type {{ path: string, id: string, line: string }[]} */
  const hits = [];
  let path = "";
  for (const raw of diff.split("\n")) {
    const file = raw.match(/^\+\+\+ [ab]\/(.+)$/);
    if (file) {
      path = file[1];
      continue;
    }
    if (!raw.startsWith("+") || raw.startsWith("+++")) continue;
    const line = raw.slice(1);
    for (const p of PATTERNS) {
      if (p.re.test(line)) hits.push({ path, id: p.id, line: line.trim() });
    }
  }
  return hits;
}

/**
 * @param {string} diff
 * @param {string} prBody
 */
export function checkGuardrails(diff, prBody) {
  const hits = findWeakenedGuardrails(diff);
  const justified = new Set(parseGuardrailJustifications(prBody).map((j) => j.ref));
  const missing = hits.filter((h) => {
    const key = `${h.path}:${h.id}`;
    return !justified.has(key) && !justified.has(h.id) && !justified.has(h.path);
  });
  return { hits, missing };
}

function main() {
  const diff =
    process.env.GUARDRAILS_DIFF ??
    (process.env.GUARDRAILS_DIFF_FILE
      ? readFileSync(process.env.GUARDRAILS_DIFF_FILE, "utf8")
      : "");
  const prBody = process.env.GUARDRAILS_PR_BODY ?? "";
  if (!diff) {
    console.error(
      "guardrails — diff vide (définir GUARDRAILS_DIFF_FILE ou GUARDRAILS_DIFF)",
    );
    process.exit(1);
  }
  const { hits, missing } = checkGuardrails(diff, prBody);
  if (hits.length === 0) {
    console.log("guardrails — aucun affaiblissement détecté");
    return;
  }
  console.log(`guardrails — ${hits.length} occurrence(s), ${missing.length} non justifiée(s)`);
  for (const h of missing) {
    console.error(`- ${h.path}:${h.id} — ${h.line}`);
  }
  if (missing.length) {
    console.error(
      "Ajoute une entrée sous « ## Justification garde-fous » : `- \\`chemin:id\\` — raison`",
    );
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith("guardrails.mjs")) {
  main();
}
