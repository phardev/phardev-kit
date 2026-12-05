#!/usr/bin/env node
/**
 * Synchronise les artefacts kit embarqués, puis recalcule `template/.kit/kit.lock`.
 *
 * - Copie `docs/adr/*` → `template/.kit/adr/`
 * - Copie `CONTEXT.md` (racine kit) → `template/.kit/GLOSSARY-kit.md`
 * - Empreintes sha256 des fichiers verrouillés
 *
 * Usage:
 *   node scripts/build-kit-lock.mjs          # sync + écrit le lock
 *   node scripts/build-kit-lock.mjs --check  # échoue si sync ou lock périmés
 *
 * Node pur — aucune dépendance npm.
 */
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const templateRoot = join(repoRoot, "template");
const lockPath = join(templateRoot, ".kit", "kit.lock");
const knipPath = join(templateRoot, "knip.json");
const adrSrc = join(repoRoot, "docs", "adr");
const adrDst = join(templateRoot, ".kit", "adr");
const contextSrc = join(repoRoot, "CONTEXT.md");
const glossaryKitDst = join(templateRoot, ".kit", "GLOSSARY-kit.md");

/** Version du kit embarquée dans le lock. */
const KIT_VERSION = "1.0.0-rc.10";

const KNIP_IGNORE_ISSUE_KINDS = ["exports", "types", "nsExports", "nsTypes"];
const KNIP_CODE_EXT = /\.(?:[cm]?[jt]sx?)$/;

/**
 * Préfixes / fichiers verrouillés, relatifs à la racine du projet généré.
 * Tout fichier sous `.kit/` hors `kit.lock` doit être couvert (détecté par check-kit-lock).
 */
/**
 * Aligné sur `template/.kit/scripts/kit-lock-coverage.mjs` (KIT_COVERAGE_PREFIXES)
 * + ISSUE_TEMPLATE / CODEOWNERS / renovate (fichiers unitaires).
 */
export const LOCKED_PREFIXES = [
  // Tout .kit/ sauf kit.lock (voir LOCKED_PREFIX_EXCLUDES)
  ".kit/",
  ".github/ISSUE_TEMPLATE/",
  ".github/workflows/",
  // Lot 4b — socle core (ADR-0020) ; project/** reste libre
  "packages/core/src/engine/",
  // ADR-0020 — packages kit (auth, linters, design system, intégrations, db socle)
  "packages/auth/",
  "packages/config/",
  "packages/ui/",
  "packages/integrations/",
  // schema/** reste projet — filtré dans listLockedPaths
  "packages/db/src/",
];

/** Préfixes exclus du lock même s'ils matchent LOCKED_PREFIXES (= zones projet). */
export const LOCKED_PREFIX_EXCLUDES = [
  "packages/db/src/schema/",
  "packages/integrations/src/adapters/",
  "packages/ui/src/project/",
  ".kit/kit.lock",
];

export const LOCKED_FILES = [
  ".github/CODEOWNERS",
  ".github/pull_request_template.md",
  "renovate.json",
];

/**
 * @param {Buffer | string} content
 * @returns {string}
 */
function sha256(content) {
  return createHash("sha256").update(content).digest("hex");
}

/**
 * @param {string} dir
 * @param {string} base
 * @returns {string[]}
 */
const SKIP_LOCK_DIRS = new Set([
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".turbo",
]);

function listFiles(dir, base) {
  /** @type {string[]} */
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIP_LOCK_DIRS.has(entry.name)) continue;
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFiles(abs, base));
      continue;
    }
    if (entry.isFile()) {
      out.push(relative(base, abs).split("\\").join("/"));
    }
  }
  return out;
}

/**
 * @returns {string[]}
 */
export function listLockedPaths() {
  /** @type {string[]} */
  const paths = [];
  for (const prefix of LOCKED_PREFIXES) {
    const abs = join(templateRoot, prefix);
    if (prefix.endsWith("/")) {
      paths.push(...listFiles(abs, templateRoot));
    } else if (existsSync(abs) && statSync(abs).isFile()) {
      paths.push(prefix);
    }
  }
  for (const f of LOCKED_FILES) {
    paths.push(f);
  }
  return [...new Set(paths)]
    .filter(
      (p) => !LOCKED_PREFIX_EXCLUDES.some((ex) => p === ex.slice(0, -1) || p.startsWith(ex)),
    )
    .sort();
}

/**
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function filesEqual(a, b) {
  if (!existsSync(a) || !existsSync(b)) return false;
  return readFileSync(a).equals(readFileSync(b));
}

/**
 * @returns {string[]} messages d'écart
 */
export function diffEmbeddedKitDocs() {
  /** @type {string[]} */
  const msgs = [];

  if (!existsSync(contextSrc)) {
    msgs.push("CONTEXT.md manquant à la racine du kit");
  } else if (!existsSync(glossaryKitDst)) {
    msgs.push(".kit/GLOSSARY-kit.md manquant — lance: node scripts/build-kit-lock.mjs");
  } else if (!filesEqual(contextSrc, glossaryKitDst)) {
    msgs.push(
      ".kit/GLOSSARY-kit.md périmé par rapport à CONTEXT.md — lance: node scripts/build-kit-lock.mjs",
    );
  }

  if (!existsSync(adrSrc) || !statSync(adrSrc).isDirectory()) {
    msgs.push("docs/adr/ manquant dans le kit");
    return msgs;
  }

  const srcFiles = listFiles(adrSrc, adrSrc).sort();
  const dstFiles = existsSync(adrDst) ? listFiles(adrDst, adrDst).sort() : [];

  for (const f of srcFiles) {
    if (!dstFiles.includes(f)) {
      msgs.push(`.kit/adr/${f} manquant — lance: node scripts/build-kit-lock.mjs`);
      continue;
    }
    if (!filesEqual(join(adrSrc, f), join(adrDst, f))) {
      msgs.push(
        `.kit/adr/${f} périmé par rapport à docs/adr/${f} — lance: node scripts/build-kit-lock.mjs`,
      );
    }
  }
  for (const f of dstFiles) {
    if (!srcFiles.includes(f)) {
      msgs.push(
        `.kit/adr/${f} présent mais absent de docs/adr/ — lance: node scripts/build-kit-lock.mjs`,
      );
    }
  }

  return msgs;
}

export function syncEmbeddedKitDocs() {
  mkdirSync(join(templateRoot, ".kit"), { recursive: true });
  if (existsSync(adrDst)) {
    rmSync(adrDst, { recursive: true, force: true });
  }
  mkdirSync(adrDst, { recursive: true });
  cpSync(adrSrc, adrDst, { recursive: true });
  cpSync(contextSrc, glossaryKitDst);
}

/**
 * @returns {{ version: string, files: Record<string, string> }}
 */
export function buildLock() {
  /** @type {Record<string, string>} */
  const files = {};
  for (const rel of listLockedPaths()) {
    const abs = join(templateRoot, rel);
    if (!existsSync(abs)) {
      throw new Error(`fichier verrouillé manquant: ${rel}`);
    }
    files[rel] = sha256(readFileSync(abs));
  }
  return { version: KIT_VERSION, files };
}

/**
 * Chemins `packages/**` du lock analysables par knip → ignoreIssues exacts
 * (pas de globs packages/**).
 *
 * @param {Record<string, string>} lockFiles
 * @returns {Record<string, string[]>}
 */
export function knipIgnoreIssuesFromLock(lockFiles) {
  /** @type {Record<string, string[]>} */
  const out = {};
  for (const rel of Object.keys(lockFiles).toSorted()) {
    if (!rel.startsWith("packages/")) continue;
    if (!KNIP_CODE_EXT.test(rel)) continue;
    if (rel.includes(".test.") || rel.includes(".spec.")) continue;
    out[rel] = [...KNIP_IGNORE_ISSUE_KINDS];
  }
  return out;
}

/**
 * @param {Record<string, string>} lockFiles
 * @returns {{ knip: object, changed: boolean }}
 */
export function syncKnipIgnoreIssues(lockFiles) {
  const knip = JSON.parse(readFileSync(knipPath, "utf8"));
  const next = knipIgnoreIssuesFromLock(lockFiles);
  const prev = knip.ignoreIssues ?? {};
  const changed = JSON.stringify(prev) !== JSON.stringify(next);
  knip.ignoreIssues = next;
  return { knip, changed };
}

/**
 * @param {{ version: string, files: Record<string, string> }} lock
 * @returns {string}
 */
function serialize(lock) {
  return `${JSON.stringify(lock, null, 2)}\n`;
}

async function main() {
  const checkOnly = process.argv.includes("--check");
  const coverage = await import(
    pathToFileURL(join(templateRoot, ".kit/scripts/kit-lock-coverage.mjs")).href
  );

  if (checkOnly) {
    const syncDiffs = diffEmbeddedKitDocs();
    if (syncDiffs.length > 0) {
      for (const m of syncDiffs) console.error(m);
      process.exit(1);
    }

    const next = buildLock();
    const nextRaw = serialize(next);
    let currentRaw;
    try {
      currentRaw = readFileSync(lockPath, "utf8");
    } catch {
      console.error(
        `template/.kit/kit.lock manquant ou illisible — lance: node scripts/build-kit-lock.mjs`,
      );
      process.exit(1);
    }

    if (currentRaw !== nextRaw) {
      console.error(
        `template/.kit/kit.lock n'est pas à jour — lance: node scripts/build-kit-lock.mjs`,
      );
      process.exit(1);
    }

    const { changed } = syncKnipIgnoreIssues(next.files);
    if (changed) {
      console.error(
        `template/knip.json ignoreIssues désynchronisé du kit.lock — lance: node scripts/build-kit-lock.mjs`,
      );
      process.exit(1);
    }

    const gaps = coverage.findKitLockCoverageGaps(templateRoot, next.files, {
      existsSync,
      readdirSync,
      join,
      relative,
    });
    if (gaps.length > 0) {
      console.error(
        `Couverture kit.lock incomplète (${gaps.length}) — lance: node scripts/build-kit-lock.mjs`,
      );
      for (const g of gaps.slice(0, 40)) console.error(`  ${g}`);
      process.exit(1);
    }

    console.log(`template/.kit/kit.lock à jour (v${next.version})`);
    return;
  }

  syncEmbeddedKitDocs();
  const next = buildLock();
  writeFileSync(lockPath, serialize(next), "utf8");
  const { knip, changed } = syncKnipIgnoreIssues(next.files);
  writeFileSync(knipPath, `${JSON.stringify(knip, null, 2)}\n`, "utf8");
  const gaps = coverage.findKitLockCoverageGaps(templateRoot, next.files, {
    existsSync,
    readdirSync,
    join,
    relative,
  });
  if (gaps.length > 0) {
    console.error(
      `Couverture kit.lock incomplète après rebuild (${gaps.length})`,
    );
    for (const g of gaps.slice(0, 40)) console.error(`  ${g}`);
    process.exit(1);
  }
  console.log(
    `Écrit ${lockPath} (v${next.version}, ${Object.keys(next.files).length} fichiers)`,
  );
  console.log(
    `knip.json ignoreIssues ${changed ? "mis à jour" : "déjà à jour"} (${Object.keys(knip.ignoreIssues).length} fichiers kit.lock)`,
  );
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
