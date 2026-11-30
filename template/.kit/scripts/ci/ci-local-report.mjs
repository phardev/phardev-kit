/**
 * Rapport Markdown pour coller dans une PR (KIT-0017 / ci:local).
 */
import { spawnSync } from "node:child_process";

/**
 * @typedef {{
 *   name: string,
 *   ok: boolean,
 *   skipped?: boolean,
 *   detail?: string,
 *   ms: number,
 * }} CiLocalStep
 */

/**
 * Refuse un working tree dirty : le SHA du rapport ne correspondrait plus aux fichiers.
 * @param {string} [cwd]
 */
export function assertGitWorktreeClean(cwd = process.cwd()) {
  const r = spawnSync("git", ["status", "--porcelain"], {
    cwd,
    encoding: "utf8",
  });
  if (r.status !== 0) {
    throw new Error(
      `ci:local : git status --porcelain a échoué (${r.stderr || r.status})`,
    );
  }
  const dirty = (r.stdout || "").trim();
  if (dirty) {
    throw new Error(
      `ci:local refusé : modifications non commitées (le rapport SHA ne correspondrait pas).\n${dirty}\nCommit ou stash, puis relancer.`,
    );
  }
}

/**
 * Un contrôle en échec, ou un skip sans raison → échec global (exit ≠ 0).
 * @param {CiLocalStep[]} steps
 */
export function ciLocalHasFailure(steps) {
  return steps.some((s) => {
    if (s.skipped) return !(s.detail || "").trim();
    return !s.ok;
  });
}

/**
 * Libellé résultat pour le rapport (skip = « SAUTÉ — raison », jamais silencieux).
 * @param {CiLocalStep} s
 */
export function formatStepStatus(s) {
  if (s.skipped) {
    const reason = (s.detail || "").trim() || "raison manquante";
    return `SAUTÉ — ${reason}`;
  }
  return s.ok ? "✅ OK" : "❌ KO";
}

/**
 * @param {{
 *   kind: "project" | "kit",
 *   commitSha: string,
 *   baseRef: string,
 *   startedAt: Date,
 *   finishedAt: Date,
 *   steps: CiLocalStep[],
 *   risk?: { level: string, label: string, reasons: string[] } | null,
 * }} input
 */
export function formatCiLocalReport(input) {
  const totalMs = input.finishedAt.getTime() - input.startedAt.getTime();
  const allOk = !ciLocalHasFailure(input.steps);
  const lines = [
    `## Rapport \`pnpm ci:local\` (${input.kind})`,
    "",
    `- **Commit :** \`${input.commitSha}\``,
    `- **Base :** \`${input.baseRef}\``,
    `- **Début :** ${input.startedAt.toISOString()}`,
    `- **Fin :** ${input.finishedAt.toISOString()}`,
    `- **Durée :** ${formatDuration(totalMs)}`,
    `- **Verdict :** ${allOk ? "✅ VERT" : "❌ ROUGE"}`,
    "",
    "| Contrôle | Résultat | Durée | Détail |",
    "|---|---|---|---|",
  ];
  for (const s of input.steps) {
    const status = formatStepStatus(s);
    const detail = (s.detail ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
    lines.push(
      `| ${s.name} | ${status} | ${formatDuration(s.ms)} | ${detail} |`,
    );
  }
  if (input.risk) {
    lines.push(
      "",
      `### Niveau de risque : ${riskEmoji(input.risk.level)} (\`${input.risk.label}\`)`,
      "",
      ...(input.risk.reasons.length
        ? input.risk.reasons.map((r) => `- ${r}`)
        : ["- (aucune raison listée)"]),
    );
  }
  lines.push(
    "",
    "> Victor ne merge que si ce rapport est **vert** et porte sur le **dernier commit** de la PR.",
  );
  return lines.join("\n");
}

/** @param {number} ms */
export function formatDuration(ms) {
  if (ms < 1000) return `${ms} ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)} s`;
  const m = Math.floor(s / 60);
  const rem = (s % 60).toFixed(0);
  return `${m} min ${rem} s`;
}

/** @param {string} level */
function riskEmoji(level) {
  if (level === "green") return "🟢";
  if (level === "red") return "🔴";
  return "🟡";
}

/**
 * Packages monorepo touchés (`packages/<name>/…`).
 * @param {string[]} paths
 * @returns {string[]}
 */
export function packagesFromPaths(paths) {
  /** @type {Set<string>} */
  const set = new Set();
  for (const p of paths) {
    const norm = p.replace(/\\/g, "/");
    const m = norm.match(/^packages\/([^/]+)\//);
    if (m) set.add(m[1]);
  }
  return [...set].toSorted();
}

/**
 * Vitest integration targets for touched packages (#109 / 028).
 * Touching `packages/auth` **or** `packages/db` always includes
 * `packages/auth/src` so login-lockout proofs run (fingerprint / UPSERT / purge).
 * @param {string[]} pkgs — from {@link packagesFromPaths}
 * @returns {string[]}
 */
export function integrationPackageTargets(pkgs) {
  /** @type {Set<string>} */
  const set = new Set(pkgs);
  if (set.has("auth") || set.has("db")) {
    set.add("auth");
  }
  return [...set].toSorted().map((p) => `packages/${p}/src`);
}

/**
 * Apps monorepo touchées (`apps/<name>/…`) — web / api / worker (#95).
 * @param {string[]} paths
 * @returns {string[]}
 */
export function appsFromPaths(paths) {
  /** @type {Set<string>} */
  const set = new Set();
  for (const p of paths) {
    const norm = p.replace(/\\/g, "/");
    const m = norm.match(/^apps\/([^/]+)\//);
    if (m) set.add(m[1]);
  }
  return [...set].toSorted();
}

/**
 * Le kit doit-il régénérer un projet ? (template / copier / scripts)
 * @param {string[]} paths
 */
export function kitNeedsGenerate(paths) {
  return paths.some((p) => {
    const n = p.replace(/\\/g, "/");
    return (
      n === "copier.yml" ||
      n.startsWith("template/") ||
      n.startsWith("scripts/")
    );
  });
}
