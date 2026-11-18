#!/usr/bin/env node
/**
 * Anti-usurpation des checks Governance (Lot 7).
 *
 * Un workflow hors `governance.yml` qui déclare un job id ou un `name:`
 * égal à un check réservé (risk / revue-ok / automerge) peut faire passer
 * un ruleset si `integration_id` n’est pas assez strict.
 *
 * - kit-guards : scan local de `.github/workflows/**`
 * - governance : lecture API du contenu des workflows **modifiés** dans la PR
 *   (pas d’exécution du HEAD PR)
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";

/** Checks publiés uniquement par `.github/workflows/governance.yml`. */
export const GOVERNANCE_RESERVED_CHECK_NAMES = Object.freeze([
  "risk",
  "revue-ok",
  "automerge",
]);

const GOVERNANCE_WORKFLOW_BASENAME = "governance.yml";

/**
 * @param {string} filePath
 * @returns {boolean}
 */
export function isGovernanceWorkflowPath(filePath) {
  const norm = filePath.split("\\").join("/");
  return (
    norm === `.github/workflows/${GOVERNANCE_WORKFLOW_BASENAME}` ||
    norm.endsWith(`/${GOVERNANCE_WORKFLOW_BASENAME}`)
  );
}

/**
 * Extrait les ids de jobs et les `name:` déclarés sous `jobs:`.
 * Parseur minimal YAML Actions (Node pur) — pas de dépendance yaml.
 *
 * @param {string} yaml
 * @returns {string[]}
 */
export function extractWorkflowDeclaredNames(yaml) {
  /** @type {Set<string>} */
  const names = new Set();
  const lines = yaml.split(/\r?\n/);
  let inJobs = false;
  /** @type {number | null} */
  let jobKeyIndent = null;

  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    if (!inJobs) {
      if (/^jobs:\s*(#.*)?$/.test(trimmed)) {
        inJobs = true;
      }
      continue;
    }

    // Autre clé top-level → fin de jobs
    if (/^[A-Za-z0-9_-]+:/.test(line) && !line.startsWith(" ")) {
      inJobs = false;
      jobKeyIndent = null;
      continue;
    }

    const indent = line.match(/^ */)?.[0].length ?? 0;

    // Job id : premier niveau sous jobs (indent 2 typiquement)
    const jobId = line.match(/^([ ]+)([A-Za-z0-9_-]+):\s*(#.*)?$/);
    if (jobId) {
      const idIndent = jobId[1].length;
      if (jobKeyIndent === null || idIndent === jobKeyIndent) {
        jobKeyIndent = idIndent;
        names.add(jobId[2]);
        continue;
      }
    }

    // name: sous un job (ou step — on accepte ; collision step name rare mais défensive)
    const nameMatch = line.match(
      /^[ ]+name:\s*(?:['"]([^'"]+)['"]|([^#]+?))\s*(#.*)?$/,
    );
    if (nameMatch && indent > (jobKeyIndent ?? 0)) {
      const value = (nameMatch[1] ?? nameMatch[2] ?? "").trim();
      if (value) names.add(value);
    }
  }

  return [...names];
}

/**
 * @param {string} filePath
 * @param {string} yaml
 * @param {readonly string[]} [reserved]
 * @returns {{ path: string, name: string }[]}
 */
export function findReservedNameCollisions(
  filePath,
  yaml,
  reserved = GOVERNANCE_RESERVED_CHECK_NAMES,
) {
  if (isGovernanceWorkflowPath(filePath)) return [];
  const reservedSet = new Set(reserved);
  /** @type {{ path: string, name: string }[]} */
  const hits = [];
  for (const name of extractWorkflowDeclaredNames(yaml)) {
    if (reservedSet.has(name)) {
      hits.push({ path: filePath, name });
    }
  }
  return hits;
}

/**
 * @param {string} workflowsDir
 * @returns {string[]}
 */
function listWorkflowFiles(workflowsDir) {
  if (!existsSync(workflowsDir) || !statSync(workflowsDir).isDirectory()) {
    return [];
  }
  /** @type {string[]} */
  const out = [];
  for (const entry of readdirSync(workflowsDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (!/\.(yml|yaml)$/i.test(entry.name)) continue;
    out.push(join(workflowsDir, entry.name));
  }
  return out.sort();
}

/**
 * Scan local (kit-guards) — tous les workflows sauf governance.yml.
 *
 * @param {string} projectRoot
 * @param {readonly string[]} [reserved]
 * @returns {{ path: string, name: string }[]}
 */
export function scanLocalWorkflowsForReservedNames(
  projectRoot,
  reserved = GOVERNANCE_RESERVED_CHECK_NAMES,
) {
  const workflowsDir = join(projectRoot, ".github", "workflows");
  /** @type {{ path: string, name: string }[]} */
  const hits = [];
  for (const abs of listWorkflowFiles(workflowsDir)) {
    const rel = relative(projectRoot, abs).split("\\").join("/");
    const yaml = readFileSync(abs, "utf8");
    hits.push(...findReservedNameCollisions(rel, yaml, reserved));
  }
  return hits;
}

/**
 * @param {string[]} args
 * @returns {unknown}
 */
function defaultGhJson(args) {
  const r = spawnSync("gh", ["api", ...args], { encoding: "utf8" });
  if (r.status !== 0) {
    throw new Error(r.stderr || r.stdout || "gh api failed");
  }
  return JSON.parse(r.stdout || "null");
}

/**
 * Contenu fichier via Contents API (ref = head SHA de la PR).
 *
 * @param {string} repo
 * @param {string} path
 * @param {string} ref
 * @param {(args: string[]) => unknown} ghJson
 * @returns {string}
 */
export function fetchFileContentAtRef(repo, path, ref, ghJson = defaultGhJson) {
  const encodedPath = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const data = /** @type {{ content?: string, encoding?: string }} */ (
    ghJson([
      `repos/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`,
    ])
  );
  if (!data?.content || data.encoding !== "base64") {
    throw new Error(`contenu illisible pour ${path}@${ref}`);
  }
  return Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8");
}

/**
 * Workflows modifiés dans la PR (hors governance.yml) → collisions réservées.
 *
 * @param {string} repo
 * @param {number} pr
 * @param {{
 *   ghJson?: (args: string[]) => unknown,
 *   reserved?: readonly string[],
 * }} [opts]
 * @returns {{ path: string, name: string }[]}
 */
export function scanPrWorkflowsForReservedNames(repo, pr, opts = {}) {
  const ghJson = opts.ghJson ?? defaultGhJson;
  const reserved = opts.reserved ?? GOVERNANCE_RESERVED_CHECK_NAMES;

  const meta = /** @type {{ head?: { sha?: string } }} */ (
    ghJson([`repos/${repo}/pulls/${pr}`])
  );
  const headSha = meta?.head?.sha;
  if (!headSha) {
    throw new Error(`PR #${pr} sans head SHA`);
  }

  /** @type {{ filename: string, status: string }[]} */
  const files = [];
  let page = 1;
  for (;;) {
    const chunk = /** @type {{ filename: string, status: string }[] | null} */ (
      ghJson([`repos/${repo}/pulls/${pr}/files?per_page=100&page=${page}`])
    );
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    files.push(...chunk);
    if (chunk.length < 100) break;
    page += 1;
  }

  /** @type {{ path: string, name: string }[]} */
  const hits = [];
  for (const f of files) {
    const path = f.filename.split("\\").join("/");
    if (!path.startsWith(".github/workflows/")) continue;
    if (!/\.(yml|yaml)$/i.test(path)) continue;
    if (f.status === "removed") continue;
    if (isGovernanceWorkflowPath(path)) continue;

    const yaml = fetchFileContentAtRef(repo, path, headSha, ghJson);
    hits.push(...findReservedNameCollisions(path, yaml, reserved));
  }
  return hits;
}

/**
 * @param {{ path: string, name: string }[]} hits
 * @returns {string}
 */
export function formatReservedNameFailures(hits) {
  const lines = hits.map(
    (h) =>
      `check réservé usurpable : « ${h.name} » dans ${h.path} (réservé à governance.yml)`,
  );
  return lines.join("\n");
}

function main() {
  const mode = process.argv[2] || "local";

  if (mode === "local") {
    const root = process.cwd();
    const hits = scanLocalWorkflowsForReservedNames(root);
    if (hits.length > 0) {
      console.error(formatReservedNameFailures(hits));
      process.exit(1);
    }
    console.log("reserved-check-names — OK (scan local)");
    return;
  }

  if (mode === "pr-api") {
    const repo = process.env.RISK_REPO;
    const pr = Number(process.env.RISK_PR);
    if (!repo || !Number.isInteger(pr) || pr < 1) {
      console.error("reserved-check-names pr-api — RISK_REPO / RISK_PR requis");
      process.exit(1);
    }
    const hits = scanPrWorkflowsForReservedNames(repo, pr);
    if (hits.length > 0) {
      console.error(formatReservedNameFailures(hits));
      process.exit(1);
    }
    console.log("reserved-check-names — OK (workflows PR via API)");
    return;
  }

  console.error("Usage: node reserved-check-names.mjs [local|pr-api]");
  process.exit(1);
}

if (process.argv[1]?.endsWith("reserved-check-names.mjs")) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
