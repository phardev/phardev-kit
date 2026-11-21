/**
 * Calcul du niveau de risque PR (KIT-0019 / Lot 7).
 * Pur : pas d'I/O réseau. Entrées = chemins + diffs + corps de PR.
 *
 * 🟢 uniquement sur liste explicite. Tout chemin non listé → 🟡 minimum.
 */
/** @typedef {"green" | "yellow" | "red"} RiskLevel */

export const RISK_LABELS = {
  green: "risque-🟢",
  yellow: "risque-🟡",
  red: "risque-🔴",
};

export const REVUE_OK_LABEL = "revue-ok";

/** Patterns that stay 🟢 when matched (and no promotion). */
export const GREEN_GLOBS = [
  "apps/*/components/**",
  "apps/*/src/components/**",
  "**/*.css",
  "**/*.scss",
  "**/styles/**",
  "**/i18n/**",
  "**/locales/**",
  "**/messages/**",
  "docs/**",
  "**/public/**/*.svg",
  "**/public/**/*.png",
  "**/public/**/*.jpg",
  "**/public/**/*.webp",
];

/**
 * Chemins UI projet : validation visuelle Victor (revue-ok, jamais d'automerge).
 * Inclut `src/` (layout template) et sans `src/` (apps Next classiques).
 */
export const VISUAL_REVIEW_GLOBS = [
  "apps/*/app/**",
  "apps/*/src/app/**",
  "apps/*/components/**",
  "apps/*/src/components/**",
  "packages/ui/**",
];

export const VISUAL_REVIEW_REASON =
  "validation visuelle de Victor requise";

/** Always 🔴 when matched. */
export const RED_GLOBS = [
  ".kit/**",
  ".github/workflows/**",
  ".github/CODEOWNERS",
  "packages/auth/**",
  "packages/db/**",
  "packages/integrations/**",
  "packages/core/src/engine/**",
  "packages/core/src/project/permissions.ts",
  "apps/*/proxy.ts",
  "apps/*/src/proxy.ts",
  "apps/*/src/security/**",
  "apps/*/src/middleware/**",
  "apps/*/src/middleware.ts",
  "eslint.config.*",
  "**/eslint.config.*",
  "tsconfig*.json",
  "**/tsconfig*.json",
  "vitest*.ts",
  "vitest*.mjs",
  "**/vitest*.ts",
  "**/vitest*.mjs",
  "playwright.config.*",
  "**/playwright.config.*",
  ".semgrep.yml",
  "semgrep.yml",
  "**/.semgrep.yml",
  "**/semgrep.yml",
  ".gitleaks.toml",
  "gitleaks.toml",
  "knip.json",
  "knip.ts",
  "knip.config.*",
  "**/knip.json",
  "**/knip.config.*",
  ".kit/scripts/ci/**",
];

const CONTENT_PROMOTE_YELLOW = [
  /["']use server["']/,
  /\bprocess\.env\b/,
  /\bfetch\s*\(/,
  /\bdangerouslySetInnerHTML\b/,
];

/** Extensions où la promotion contenu s'applique (jamais .md / .html / docs prose). */
const CODE_EXT_FOR_CONTENT_PROMOTE = /\.(?:ts|tsx|js|mjs|cjs|jsx)$/i;

const LEVEL_RANK = { green: 0, yellow: 1, red: 2 };

/**
 * Promotion contenu uniquement sur fichiers de code (.ts/.tsx/.js/.mjs/.cjs/.jsx).
 * @param {string} path
 */
export function isCodeFileForContentPromote(path) {
  const norm = path.replace(/\\/g, "/");
  const base = norm.split("/").pop() ?? "";
  return CODE_EXT_FOR_CONTENT_PROMOTE.test(base);
}

/**
 * Kit repo paths live under `template/` ; evaluate them like a generated project
 * (`template/packages/db/**` ≡ `packages/db/**` → 🔴).
 * @param {string} path
 */
export function normalizeRiskPath(path) {
  const norm = path.replace(/\\/g, "/").replace(/^\.\//, "");
  return norm.replace(/^template\//, "");
}

/**
 * @param {string} path
 * @param {string} pattern
 */
export function matchGlob(path, pattern) {
  const norm = normalizeRiskPath(path);
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, "\0")
    .replace(/\*/g, "[^/]*")
    .replace(/\0/g, ".*");
  return new RegExp(`^${escaped}$`).test(norm);
}

/**
 * @param {string} path
 * @param {string[]} globs
 */
export function matchesAny(path, globs) {
  return globs.some((g) => matchGlob(path, g));
}

/**
 * @param {RiskLevel} a
 * @param {RiskLevel} b
 * @returns {RiskLevel}
 */
export function maxLevel(a, b) {
  return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
}

/**
 * @param {string} path
 * @param {string} [patch]
 * @returns {RiskLevel}
 */
export function levelForPath(path, patch = "") {
  const norm = normalizeRiskPath(path);

  if (matchesAny(norm, RED_GLOBS)) return "red";

  if (/(^|\/)package\.json$/.test(norm)) {
    return packageJsonLevel(patch);
  }

  if (matchesAny(norm, GREEN_GLOBS)) {
    if (
      isCodeFileForContentPromote(norm) &&
      CONTENT_PROMOTE_YELLOW.some((re) => re.test(patch))
    ) {
      return "yellow";
    }
    return "green";
  }

  return "yellow";
}

/**
 * New dependency key → 🔴. Version-only bump → 🟡. Other package.json → 🟡.
 * @param {string} patch
 * @returns {RiskLevel}
 */
export function packageJsonLevel(patch) {
  if (!patch || !patch.trim()) return "yellow";

  const depKey =
    /"(?:dependencies|devDependencies|peerDependencies|optionalDependencies)"\s*:/;
  const lines = patch.split("\n");
  let inDeps = false;
  let sawNewDep = false;

  const removedKeys = new Set();
  for (const line of lines) {
    if (line.startsWith("-") && !line.startsWith("---")) {
      const m = line.slice(1).match(/^\s*"([^"]+)"\s*:\s*"/);
      if (m) removedKeys.add(m[1]);
    }
  }

  for (const line of lines) {
    if (line.startsWith("@@") || /^diff |^index |^--- |^\+\+\+ /.test(line)) {
      continue;
    }
    if (!line.length) continue;
    const mark = line[0];
    if (mark !== " " && mark !== "+" && mark !== "-") continue;
    const body = line.slice(1);

    if (depKey.test(body)) inDeps = true;
    if (inDeps && /^\s*\}/.test(body)) inDeps = false;

    if (mark !== "+" || !inDeps) continue;
    const m = body.match(/^\s*"([^"]+)"\s*:\s*"([^"]*)"/);
    if (!m) continue;
    const key = m[1];
    if (key === "version" || key === "name" || key === "private") continue;
    if (!removedKeys.has(key)) sawNewDep = true;
  }

  if (sawNewDep) return "red";
  return "yellow";
}

/** @param {string} s */
function escapeReg(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * @param {string} path
 */
export function pathRequiresVisualReview(path) {
  return matchesAny(normalizeRiskPath(path), VISUAL_REVIEW_GLOBS);
}

/**
 * @typedef {{ path: string, patch?: string, status?: string }} ChangedFile
 *
 * @param {{
 *   files: ChangedFile[],
 *   prBody?: string,
 * }} input
 */
export function computeRisk(input) {
  /** @type {RiskLevel} */
  let level = "green";
  /** @type {string[]} */
  const reasons = [];

  if (!input.files.length) {
    level = "yellow";
    reasons.push("aucun fichier modifié → 🟡 (défaut prudent)");
  }

  let visualReview = false;
  for (const f of input.files) {
    const fileLevel = levelForPath(f.path, f.patch ?? "");
    if (LEVEL_RANK[fileLevel] > LEVEL_RANK[level]) {
      level = fileLevel;
    }
    if (fileLevel !== "green") {
      reasons.push(`${f.path} → ${emoji(fileLevel)}`);
    }
    if (pathRequiresVisualReview(f.path)) {
      visualReview = true;
    }
  }

  const justifications = parseGuardrailJustifications(input.prBody ?? "");
  if (justifications.length > 0) {
    level = maxLevel(level, "yellow");
    reasons.push(
      `justification garde-fous (${justifications.length}) → min 🟡 — ${justifications.map((j) => j.ref).join("; ")}`,
    );
  }

  if (visualReview) {
    reasons.push(`${VISUAL_REVIEW_REASON} → revue-ok requis (pas d'automerge)`);
  }

  const requireRevueOk = level === "red" || visualReview;

  return {
    level,
    label: RISK_LABELS[level],
    requireRevueOk,
    allowAutomerge:
      level === "green" && !visualReview && justifications.length === 0,
    reasons,
    justifications,
    visualReview,
  };
}

/**
 * @param {string} body
 * @returns {{ ref: string, reason: string }[]}
 */
export function parseGuardrailJustifications(body) {
  const start = body.search(/^##\s*Justification garde-fous\s*$/im);
  if (start < 0) return [];
  const rest = body.slice(start).split(/\n##\s+/)[0] ?? "";
  /** @type {{ ref: string, reason: string }[]} */
  const out = [];
  for (const line of rest.split("\n")) {
    const m = line.match(/^-\s*`([^`]+)`\s*[—–-]\s*(.+)\s*$/);
    if (m) out.push({ ref: m[1], reason: m[2].trim() });
  }
  return out;
}

/** @param {RiskLevel} level */
export function emoji(level) {
  if (level === "green") return "🟢";
  if (level === "red") return "🔴";
  return "🟡";
}

/**
 * Format commentaire PR.
 * @param {ReturnType<typeof computeRisk>} result
 */
export function formatRiskComment(result) {
  const lines = [
    `## Niveau de risque : ${emoji(result.level)}`,
    "",
    ...result.reasons.map((r) => `- ${r}`),
  ];
  if (result.justifications.length) {
    lines.push("", "### Justifications garde-fous reprises");
    for (const j of result.justifications) {
      lines.push(`- \`${j.ref}\` — ${j.reason}`);
    }
  }
  if (result.requireRevueOk) {
    lines.push("", "⏳ Check **revue-ok** requis avant merge.");
  }
  if (result.allowAutomerge) {
    lines.push("", "🤖 Automerge 🟢 possible quand tous les checks sont verts.");
  }
  return lines.join("\n");
}
