#!/usr/bin/env node
/**
 * Budgets de taille / complexité (kit.config.ts — KIT-0020 / #18).
 * Compte les lignes de fichier et de fonction (heuristique TS/JS).
 * Complexité cognitive : approx. (if/for/while/case/&&/||/??/catch/ternary).
 *
 * Projet généré : exclut les chemins listés dans `.kit/kit.lock`, tout `.kit/`,
 * et les expositions skills (`.claude/skills/`, `.cursor/skills/` — miroirs de
 * `.kit/skills/`, KIT-0027). Le code métier sous packages/* reste soumis.
 *
 * Entrées :
 *   BUDGETS_FILES — chemins relatifs, un par ligne (optionnel)
 *   BUDGETS_FILES_FILE — fichier contenant ces chemins (évite ARG_MAX)
 *   BUDGETS_INCLUDE_KIT_LOCK=1 — ne pas exclure kit.lock (CI kit)
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const CODE_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  "coverage",
  "e2e",
  "__screenshots__",
]);

/**
 * @returns {Set<string>}
 */
export function loadKitLockPaths() {
  const lockPath = join(ROOT, ".kit", "kit.lock");
  /** @type {Set<string>} */
  const out = new Set();
  if (!existsSync(lockPath)) return out;
  try {
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    for (const p of Object.keys(lock.files ?? {})) out.add(p);
  } catch {
    // lock illisible → check-kit-lock échouera ailleurs ; ne pas bloquer ici
  }
  // kit.lock lui-même n'est jamais dans files (auto-référence)
  out.add(".kit/kit.lock");
  return out;
}

const DEFAULT_BUDGET_EXEMPT_PREFIXES = ["docs/reference/"];

/**
 * @param {string} rel
 * @param {Set<string>} locked
 * @param {readonly string[]} [prefixes]
 * @returns {boolean}
 */
export function isKitBudgetExempt(
  rel,
  locked,
  prefixes = DEFAULT_BUDGET_EXEMPT_PREFIXES,
) {
  // Tout le dossier .kit/ (scripts, ADR, lock) — hors budgets projet.
  if (rel === ".kit" || rel.startsWith(".kit/")) return true;
  // Expositions skills (KIT-0027) — source de vérité déjà sous .kit/skills/.
  if (rel.startsWith(".claude/skills/") || rel.startsWith(".cursor/skills/")) {
    return true;
  }
  for (const prefix of prefixes) {
    if (prefix && (rel === prefix.replace(/\/$/, "") || rel.startsWith(prefix))) {
      return true;
    }
  }
  return locked.has(rel);
}

/**
 * @param {string} src
 * @returns {string[]}
 */
export function parseBudgetExemptPrefixes(src) {
  const m = src.match(
    /budgetExemptPrefixes\s*:\s*\[([\s\S]*?)\]/,
  );
  if (!m) return [...DEFAULT_BUDGET_EXEMPT_PREFIXES];
  const found = [...m[1].matchAll(/["']([^"']+)["']/g)].map((x) => x[1]);
  return found.length > 0 ? found : [...DEFAULT_BUDGET_EXEMPT_PREFIXES];
}

/**
 * @returns {Promise<{
 *   maxFileLines: number,
 *   maxFunctionLines: number,
 *   maxCognitiveComplexity: number,
 *   budgetExemptPrefixes: string[],
 * }>}
 */
export async function loadBudgets() {
  const candidates = [join(ROOT, "kit.config.ts"), join(ROOT, "kit.config.mjs")];
  const defaults = {
    maxFileLines: 100,
    maxFunctionLines: 30,
    maxCognitiveComplexity: 15,
    budgetExemptPrefixes: [...DEFAULT_BUDGET_EXEMPT_PREFIXES],
  };
  for (const c of candidates) {
    if (!existsSync(c)) continue;
    if (c.endsWith(".mjs")) {
      const mod = await import(pathToFileURL(c).href);
      const cfg = mod.kitConfig ?? mod.default;
      return {
        maxFileLines: cfg.maxFileLines ?? defaults.maxFileLines,
        maxFunctionLines: cfg.maxFunctionLines ?? defaults.maxFunctionLines,
        maxCognitiveComplexity:
          cfg.maxCognitiveComplexity ?? defaults.maxCognitiveComplexity,
        budgetExemptPrefixes: Array.isArray(cfg.budgetExemptPrefixes)
          ? cfg.budgetExemptPrefixes.map(String)
          : defaults.budgetExemptPrefixes,
      };
    }
    // kit.config.ts — parse literals without executing TS.
    const src = readFileSync(c, "utf8");
    const num = (key) => {
      const m = src.match(new RegExp(`${key}\\s*:\\s*(\\d+)`));
      return m ? Number(m[1]) : undefined;
    };
    return {
      maxFileLines: num("maxFileLines") ?? defaults.maxFileLines,
      maxFunctionLines: num("maxFunctionLines") ?? defaults.maxFunctionLines,
      maxCognitiveComplexity:
        num("maxCognitiveComplexity") ?? defaults.maxCognitiveComplexity,
      budgetExemptPrefixes: parseBudgetExemptPrefixes(src),
    };
  }
  return defaults;
}

/**
 * @param {string} dir
 * @param {string[]} acc
 */
function walk(dir, acc = []) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    if (SKIP_DIRS.has(e.name)) continue;
    const abs = join(dir, e.name);
    if (e.isDirectory()) walk(abs, acc);
    else if (e.isFile() && CODE_EXT.has(extname(e.name))) acc.push(abs);
  }
  return acc;
}

/** @param {string} src */
export function cognitiveScore(src) {
  let score = 0;
  const patterns = [
    /\bif\b/g,
    /\belse\b/g,
    /\bfor\b/g,
    /\bwhile\b/g,
    /\bcase\b/g,
    /\bcatch\b/g,
    /\&\&/g,
    /\|\|/g,
    /\?\?/g,
    /\?[^:]+:/g,
  ];
  for (const re of patterns) {
    const m = src.match(re);
    if (m) score += m.length;
  }
  return score;
}

/**
 * Heuristique : blocs `function` / `=> {` avec comptage d'accolades.
 * @param {string} src
 * @returns {{ name: string, lines: number, complexity: number }[]}
 */
export function measureFunctions(src) {
  /** @type {{ name: string, lines: number, complexity: number }[]} */
  const out = [];
  const lines = src.split("\n");
  const startRe =
    /(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)|(?:const|let)\s+([A-Za-z0-9_]+)\s*=\s*(?:async\s*)?\(/;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(startRe);
    if (!m) continue;
    if (!lines[i].includes("{") && !lines.slice(i, i + 3).some((l) => l.includes("{"))) {
      continue;
    }
    let depth = 0;
    let started = false;
    let end = i;
    for (let j = i; j < lines.length; j++) {
      for (const ch of lines[j]) {
        if (ch === "{") {
          depth++;
          started = true;
        } else if (ch === "}") depth--;
      }
      end = j;
      if (started && depth === 0) break;
    }
    const body = lines.slice(i, end + 1).join("\n");
    out.push({
      name: m[1] || m[2] || "anonymous",
      lines: end - i + 1,
      complexity: cognitiveScore(body),
    });
  }
  return out;
}

/**
 * @param {{
 *   maxFileLines: number,
 *   maxFunctionLines: number,
 *   maxCognitiveComplexity: number,
 *   budgetExemptPrefixes?: string[],
 * }} budgets
 * @param {string[]} [files]
 * @param {{
 *   skipKitLock?: boolean,
 *   lockedPaths?: Set<string>,
 *   root?: string,
 *   budgetExemptPrefixes?: string[],
 * }} [opts]
 */
export function checkBudgets(budgets, files, opts = {}) {
  const root = opts.root ?? ROOT;
  const list = files ?? walk(root);
  const skipKit = opts.skipKitLock !== false && process.env.BUDGETS_INCLUDE_KIT_LOCK !== "1";
  const locked = opts.lockedPaths ?? (skipKit ? loadKitLockPaths() : new Set());
  const prefixes =
    opts.budgetExemptPrefixes ??
    budgets.budgetExemptPrefixes ??
    DEFAULT_BUDGET_EXEMPT_PREFIXES;
  /** @type {string[]} */
  const violations = [];
  for (const abs of list) {
    const rel = relative(root, abs).split("\\").join("/");
    if (rel.startsWith(".kit/skills/vendor/")) continue;
    if (rel.includes(".test.") || rel.includes(".spec.")) continue;
    if (skipKit && isKitBudgetExempt(rel, locked, prefixes)) continue;
    if (!existsSync(abs)) continue;
    if (!CODE_EXT.has(extname(abs)) && !rel.endsWith(".yml") && !rel.endsWith(".yaml") && !rel.endsWith(".json") && !rel.endsWith(".md")) {
      // non-code from BUDGETS_FILES — still count lines for yaml/json/md if requested
    }
    const src = readFileSync(abs, "utf8");
    const lineCount = src.split("\n").length;
    // Budgets de lignes / complexité : uniquement fichiers code.
    if (!CODE_EXT.has(extname(abs))) continue;
    if (lineCount > budgets.maxFileLines) {
      violations.push(
        `${rel} — ${lineCount} lignes > maxFileLines ${budgets.maxFileLines}`,
      );
    }
    for (const fn of measureFunctions(src)) {
      if (fn.lines > budgets.maxFunctionLines) {
        violations.push(
          `${rel}:${fn.name} — ${fn.lines} lignes > maxFunctionLines ${budgets.maxFunctionLines}`,
        );
      }
      if (fn.complexity > budgets.maxCognitiveComplexity) {
        violations.push(
          `${rel}:${fn.name} — complexité ${fn.complexity} > maxCognitiveComplexity ${budgets.maxCognitiveComplexity}`,
        );
      }
    }
  }
  return violations;
}

/**
 * @returns {string[] | undefined}
 */
function resolveFilesFromEnv() {
  const fromFile = process.env.BUDGETS_FILES_FILE?.trim();
  if (fromFile) {
    return readFileSync(fromFile, "utf8")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((p) => (p.startsWith("/") ? p : join(ROOT, p)));
  }
  const fromEnv = process.env.BUDGETS_FILES?.trim();
  if (!fromEnv) return undefined;
  return fromEnv
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((p) => (p.startsWith("/") ? p : join(ROOT, p)));
}

async function main() {
  const budgets = await loadBudgets();
  const files = resolveFilesFromEnv();
  // PR CI : fichiers touchés seulement (plein repo = nuit / après découpage #18).
  const violations = checkBudgets(budgets, files);
  if (violations.length) {
    console.error("budgets — dépassements :");
    for (const v of violations.slice(0, 50)) console.error(`  ${v}`);
    if (violations.length > 50) {
      console.error(`  … +${violations.length - 50} autres`);
    }
    process.exit(1);
  }
  console.log(
    `budgets — OK (file≤${budgets.maxFileLines}, fn≤${budgets.maxFunctionLines}, cog≤${budgets.maxCognitiveComplexity})`,
  );
}

if (process.argv[1]?.endsWith("budgets.mjs")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
