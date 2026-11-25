#!/usr/bin/env node
/**
 * Protège docs/reference/ (KIT-0024) :
 * - pas de modification / suppression d'un fichier présent sur la branche de base ;
 * - ajouts uniquement sous docs/reference/<source>-<AAAA-MM-JJ>/ ;
 * - pas d'import depuis apps/ ou packages/ ;
 * - branche de base introuvable → échec (jamais de succès silencieux).
 *
 * Base : --base=REF | KIT_REFERENCE_BASE | GITHUB_BASE_REF
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "../..");
const REF_DIR = "docs/reference";
const DATED_DIR_RE = /^[A-Za-z0-9._-]+-\d{4}-\d{2}-\d{2}$/;

/**
 * @param {string[]} args
 * @returns {{ status: number | null, stdout: string, stderr: string }}
 */
function git(args) {
  const result = spawnSync("git", args, {
    cwd: projectRoot,
    encoding: "utf8",
  });
  return {
    status: result.status,
    stdout: (result.stdout ?? "").trimEnd(),
    stderr: (result.stderr ?? "").trimEnd(),
  };
}

/**
 * @param {string[]} argv
 * @returns {string | null}
 */
function parseBaseArg(argv) {
  for (const a of argv) {
    if (a.startsWith("--base=")) return a.slice("--base=".length);
  }
  const idx = argv.indexOf("--base");
  if (idx !== -1 && argv[idx + 1]) return argv[idx + 1];
  return null;
}

/**
 * @param {string} raw
 * @returns {string | null}
 */
function resolveBaseRef(raw) {
  const candidates = [raw, `origin/${raw}`, `refs/remotes/origin/${raw}`];
  for (const c of candidates) {
    const r = git(["rev-parse", "--verify", `${c}^{commit}`]);
    if (r.status === 0) return c;
  }
  return null;
}

/**
 * @param {string} baseRef
 * @returns {Map<string, string>} path → blob sha
 */
function listBaseReferenceFiles(baseRef) {
  /** @type {Map<string, string>} */
  const map = new Map();
  const r = git(["ls-tree", "-r", baseRef, "--", REF_DIR]);
  if (r.status !== 0) {
    // Dossier absent sur la base = aucun fichier protégé
    if (/Not a valid object|does not exist|exists on disk/i.test(r.stderr)) {
      return map;
    }
    // ls-tree returns 0 with empty stdout if path missing in some git versions
    if (r.stdout.trim() === "" && r.status === 0) return map;
  }
  for (const line of r.stdout.split("\n")) {
    if (!line.trim()) continue;
    // <mode> <type> <sha>\t<path>
    const tab = line.indexOf("\t");
    if (tab === -1) continue;
    const meta = line.slice(0, tab).split(/\s+/);
    const path = line.slice(tab + 1);
    const sha = meta[2];
    if (meta[1] === "blob" && sha && path.startsWith(`${REF_DIR}/`)) {
      map.set(path, sha);
    }
  }
  return map;
}

/**
 * Build / cache dirs — never scan for `docs/reference` (KIT-0024 / #93).
 * Turbopack chunks under `.next` can embed that string after a local build.
 */
const IGNORE_DIR_NAMES = new Set([
  ".next",
  ".next-web",
  "dist",
  ".turbo",
  "node_modules",
  ".git",
  "coverage",
  ".vercel",
]);

/**
 * @param {string} dir
 * @param {string} base
 * @returns {string[]}
 */
function listWorktreeFiles(dir, base = projectRoot) {
  /** @type {string[]} */
  const out = [];
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return out;

  /** @param {string} current */
  function walk(current) {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const abs = join(current, entry.name);
      if (entry.isDirectory()) {
        if (IGNORE_DIR_NAMES.has(entry.name)) continue;
        walk(abs);
        continue;
      }
      if (entry.isFile()) {
        out.push(relative(base, abs).split("\\").join("/"));
      }
    }
  }
  walk(dir);
  return out.sort();
}

/**
 * @param {string} filePath relative
 * @returns {boolean}
 */
function isAllowedNewReferencePath(filePath) {
  const rest = filePath.slice(`${REF_DIR}/`.length);
  const top = rest.split("/")[0] ?? "";
  if (top === "README.md" && rest === "README.md") {
    // README racine : seulement s'il existait déjà sur la base (géré ailleurs)
    return false;
  }
  return DATED_DIR_RE.test(top);
}

/**
 * @param {string[]} roots
 */
function checkImports(roots) {
  /** @type {string[]} */
  const offenders = [];
  for (const rootRel of roots) {
    const abs = join(projectRoot, rootRel);
    if (!existsSync(abs)) continue;
    for (const file of listWorktreeFiles(abs)) {
      if (!/\.([jt]sx?|mjs|cjs|vue|css|md|json)$/i.test(file)) continue;
      let content;
      try {
        content = readFileSync(join(projectRoot, file), "utf8");
      } catch {
        continue;
      }
      if (content.includes("docs/reference")) {
        offenders.push(file);
      }
    }
  }
  return offenders;
}

function main() {
  const rawBase =
    parseBaseArg(process.argv.slice(2)) ||
    process.env.KIT_REFERENCE_BASE ||
    process.env.GITHUB_BASE_REF ||
    null;

  if (!rawBase || rawBase.trim() === "") {
    console.error(
      "check-reference: branche de base introuvable (passe --base, KIT_REFERENCE_BASE ou GITHUB_BASE_REF)",
    );
    process.exit(1);
  }

  const probe = git(["rev-parse", "--is-inside-work-tree"]);
  if (probe.status !== 0) {
    console.error("check-reference: ce répertoire n'est pas un dépôt git");
    process.exit(1);
  }

  const baseRef = resolveBaseRef(rawBase.trim());
  if (!baseRef) {
    console.error(
      `check-reference: branche de base introuvable: "${rawBase}" (échec obligatoire)`,
    );
    process.exit(1);
  }

  let failed = false;
  const baseFiles = listBaseReferenceFiles(baseRef);
  const worktreeFiles = new Set(
    listWorktreeFiles(join(projectRoot, REF_DIR)).filter((p) =>
      p.startsWith(`${REF_DIR}/`),
    ),
  );

  for (const [path, baseSha] of baseFiles) {
    if (!worktreeFiles.has(path)) {
      console.error(`${path}: supprimé par rapport à ${baseRef}`);
      failed = true;
      continue;
    }
    const cur = git(["hash-object", join(projectRoot, path)]);
    if (cur.status !== 0 || cur.stdout.trim() !== baseSha) {
      console.error(`${path}: modifié par rapport à ${baseRef}`);
      failed = true;
    }
  }

  for (const path of worktreeFiles) {
    if (baseFiles.has(path)) continue;
    if (!isAllowedNewReferencePath(path)) {
      console.error(
        `${path}: ajout hors dossier daté docs/reference/<source>-<AAAA-MM-JJ>/`,
      );
      failed = true;
    }
  }

  const imports = checkImports(["apps", "packages"]);
  for (const file of imports) {
    console.error(
      `${file}: import / référence interdite vers docs/reference/ (KIT-0024)`,
    );
    failed = true;
  }

  if (failed) {
    process.exit(1);
  }
  console.log(`check-reference OK (base=${baseRef})`);
}

main();
