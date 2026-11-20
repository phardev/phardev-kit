/**
 * Rapport Markdown pour coller dans une PR (KIT-0017 / ci:local).
 */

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
  const failed = input.steps.filter((s) => !s.ok && !s.skipped);
  const allOk = failed.length === 0;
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
    const status = s.skipped ? "⏭ skip" : s.ok ? "✅ OK" : "❌ KO";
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
