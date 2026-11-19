#!/usr/bin/env node
/**
 * Action de liste sans garde pagination → échec (#34 / #43).
 * Garde : `paginationSchema()` OU `.max(<littéral>)` sur limit/pageSize/take
 * avec littéral ≤ maxPageSize (kit.config.ts, sinon constante kit = 100).
 * `.max(variable|calcul)` → échec sauf justification garde-fou.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { parseGuardrailJustifications } from "./risk.mjs";

const ROOT = process.cwd();
/** Aligné sur `packages/core` `MAX_PAGE_SIZE` (KIT-0016). */
export const KIT_MAX_PAGE_SIZE = 100;

const LIST_NAME = /\b(list|search|findMany|index)\b/i;
const ACTIONS_DIRS = [
  "packages/core/src/project/actions",
  "packages/core/src/project",
];

/** Champ paginé suivi d'un `.max(…)`. */
const FIELD_MAX_RE =
  /\b(?:limit|pageSize|page_size|take)\b[\s\S]{0,160}?\.max\s*\(\s*([^)]+?)\s*\)/g;

/**
 * @param {string} [root]
 * @returns {number}
 */
export function loadMaxPageSize(root = ROOT) {
  const candidates = [join(root, "kit.config.ts"), join(root, "kit.config.mjs")];
  for (const c of candidates) {
    if (!existsSync(c)) continue;
    const src = readFileSync(c, "utf8");
    const m = src.match(/\bmaxPageSize\s*:\s*(\d+)\b/);
    if (m) return Number(m[1]);
  }
  return KIT_MAX_PAGE_SIZE;
}

/**
 * @param {string} arg
 * @returns {number | null} littéral numérique, sinon null
 */
export function parseMaxLiteral(arg) {
  const t = arg.trim();
  if (/^\d+$/.test(t)) return Number(t);
  return null;
}

/**
 * @param {string} src
 * @returns {{ raw: string, literal: number | null }[]}
 */
export function findLimitMaxCalls(src) {
  /** @type {{ raw: string, literal: number | null }[]} */
  const out = [];
  for (const m of src.matchAll(FIELD_MAX_RE)) {
    const raw = m[1].trim();
    out.push({ raw, literal: parseMaxLiteral(raw) });
  }
  return out;
}

/**
 * @param {string} dir
 * @param {string[]} [acc]
 */
function walkTs(dir, acc = []) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    const abs = join(dir, e.name);
    if (e.isDirectory()) walkTs(abs, acc);
    else if (e.isFile() && /\.tsx?$/.test(e.name) && !e.name.endsWith(".test.ts")) {
      acc.push(abs);
    }
  }
  return acc;
}

/**
 * @param {string} src
 * @param {string} rel
 * @param {{
 *   maxPageSize?: number,
 *   justifiedRefs?: Set<string>,
 * }} [opts]
 * @returns {string[]}
 */
export function findListActionsWithoutPagination(src, rel, opts = {}) {
  /** @type {string[]} */
  const violations = [];
  if (!/define(?:Public)?Action\s*\(/.test(src)) return violations;

  const nameMatches = [...src.matchAll(/name:\s*["'`]([^"'`]+)["'`]/g)].map(
    (m) => m[1],
  );
  const fileLooksList = LIST_NAME.test(rel);
  const actionLooksList = nameMatches.some((n) => LIST_NAME.test(n));
  if (!fileLooksList && !actionLooksList) return violations;

  if (/paginationSchema\s*\(/.test(src)) return violations;

  const maxAllowed = opts.maxPageSize ?? KIT_MAX_PAGE_SIZE;
  const justified = opts.justifiedRefs ?? new Set();
  const caps = findLimitMaxCalls(src);

  if (caps.length === 0) {
    violations.push(
      `${rel} — action de liste sans paginationSchema() ni plafond max (${nameMatches.join(", ") || "file"})`,
    );
    return violations;
  }

  for (const cap of caps) {
    if (cap.literal != null) {
      if (cap.literal > maxAllowed) {
        violations.push(
          `${rel} — plafond max(${cap.literal}) > maxPageSize ${maxAllowed}`,
        );
      }
      continue;
    }
    const keys = [
      `${rel}:pagination-nonliteral-max`,
      "pagination-nonliteral-max",
      rel,
    ];
    if (keys.some((k) => justified.has(k))) continue;
    violations.push(
      `${rel} — plafond non littéral (.max(${cap.raw})) ; justification garde-fou requise (\`${rel}:pagination-nonliteral-max\`)`,
    );
  }
  return violations;
}

function main() {
  const maxPageSize = loadMaxPageSize(ROOT);
  const prBody =
    process.env.GUARDRAILS_PR_BODY ?? process.env.PAGINATION_PR_BODY ?? "";
  const justifiedRefs = new Set(
    parseGuardrailJustifications(prBody).map((j) => j.ref),
  );

  /** @type {string[]} */
  const files = [];
  for (const d of ACTIONS_DIRS) walkTs(join(ROOT, d), files);
  const uniq = [...new Set(files)];
  /** @type {string[]} */
  const violations = [];
  for (const abs of uniq) {
    const rel = relative(ROOT, abs).split("\\").join("/");
    const src = readFileSync(abs, "utf8");
    violations.push(
      ...findListActionsWithoutPagination(src, rel, {
        maxPageSize,
        justifiedRefs,
      }),
    );
  }
  if (violations.length) {
    console.error("pagination-lint — échecs :");
    for (const v of violations) console.error(`  ${v}`);
    process.exit(1);
  }
  console.log(
    `pagination-lint — OK (${uniq.length} fichier(s), maxPageSize≤${maxPageSize})`,
  );
}

if (process.argv[1]?.endsWith("pagination-lint.mjs")) {
  main();
}
