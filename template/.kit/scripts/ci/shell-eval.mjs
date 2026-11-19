#!/usr/bin/env node
/**
 * shellcheck + interdiction d'eval sur variables d'environnement (PA-SEC-08 / #10 / #42).
 * Seuil : warnings bloquants (`-S warning`). Collecte : `*.sh` / `*.bash` + shebang shell.
 * Voir docs/ci/shell-eval.md.
 */
import { spawnSync } from "node:child_process";
import { openSync, readSync, closeSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "coverage",
  ".turbo",
  ".venv",
]);

/** Extensions clairement hors shell — pas de lecture shebang. */
const NON_SHELL_EXT =
  /\.(?:ts|tsx|js|jsx|mjs|cjs|json|md|mdx|ya?ml|toml|lock|css|scss|html|svg|png|jpe?g|gif|webp|ico|woff2?|ttf|eot|map|sql|prisma|txt|csv|xml|pdf|zip|gz|tgz|wasm|node|pyc|py|rb|go|rs|java|kt|swift|env|example|jinja|snap)$/i;

const SHELL_EXT = /\.(?:sh|bash)$/i;

/** Shebang shell : /bin/sh|bash|dash|zsh ou env sh|bash|dash|zsh. */
const SHELL_SHEBANG =
  /^#!\s*(?:\/usr\/bin\/env\s+(?:ba|da)?sh|\/usr\/bin\/env\s+zsh|\/bin\/(?:ba|da)?sh|\/bin\/zsh|\/usr\/bin\/(?:ba|da)?sh)\b/;

const EVAL_RE =
  /\beval\s+(?:["'`][^"'`]*\$\{?(?:[A-Z_][A-Z0-9_]*|![^}]+)\}?[^"'`]*["'`]|\$\{?[A-Z_][A-Z0-9_]*\}?|\$(?:[A-Z_][A-Z0-9_]*|\{[A-Z_][A-Z0-9_]*\}))/;

/**
 * @param {string} abs
 * @returns {string}
 */
export function readShebangLine(abs) {
  const fd = openSync(abs, "r");
  try {
    const buf = Buffer.alloc(120);
    const n = readSync(fd, buf, 0, buf.length, 0);
    const text = buf.subarray(0, n).toString("utf8");
    const nl = text.indexOf("\n");
    return (nl === -1 ? text : text.slice(0, nl)).replace(/\r$/, "");
  } finally {
    closeSync(fd);
  }
}

/**
 * @param {string} name
 * @param {string} abs
 * @returns {boolean}
 */
export function isShellEntrypoint(name, abs) {
  if (SHELL_EXT.test(name)) return true;
  if (NON_SHELL_EXT.test(name)) return false;
  try {
    return SHELL_SHEBANG.test(readShebangLine(abs));
  } catch {
    return false;
  }
}

/**
 * @param {string} dir
 * @param {string[]} [acc]
 * @returns {string[]}
 */
export function collectShellFiles(dir, acc = []) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    if (e.name === "." || e.name === "..") continue;
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      collectShellFiles(join(dir, e.name), acc);
      continue;
    }
    if (!e.isFile()) continue;
    const abs = join(dir, e.name);
    if (isShellEntrypoint(e.name, abs)) acc.push(abs);
  }
  return acc;
}

/**
 * @param {string} content
 * @param {string} rel
 */
export function findEvalOnEnv(content, rel) {
  /** @type {string[]} */
  const hits = [];
  const lines = content.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*#/.test(line)) continue;
    if (EVAL_RE.test(line) || /\beval\s+"\$/.test(line) || /\beval\s+'\$/.test(line)) {
      hits.push(`${rel}:${i + 1}: ${line.trim()}`);
    }
  }
  return hits;
}

function main() {
  const files = collectShellFiles(ROOT);
  /** @type {string[]} */
  const evalHits = [];
  for (const abs of files) {
    const rel = relative(ROOT, abs);
    const content = readFileSync(abs, "utf8");
    evalHits.push(...findEvalOnEnv(content, rel));
  }
  if (evalHits.length) {
    console.error("shell-eval — eval sur variable d'environnement interdit :");
    for (const h of evalHits) console.error(`  ${h}`);
    process.exit(1);
  }

  if (files.length === 0) {
    console.log("shell-eval — aucun script shell (OK)");
  } else {
    // -S warning : warnings (SC2034, …) bloquants — docs/ci/shell-eval.md
    const sc = spawnSync("shellcheck", ["-x", "-S", "warning", ...files], {
      encoding: "utf8",
      cwd: ROOT,
    });
    if (sc.error && sc.error.code === "ENOENT") {
      console.error("shell-eval — shellcheck introuvable (installe-le en CI)");
      process.exit(1);
    }
    if (sc.stdout) console.log(sc.stdout);
    if (sc.stderr) console.error(sc.stderr);
    if (sc.status !== 0) {
      process.exit(sc.status ?? 1);
    }
    console.log(
      `shell-eval — shellcheck OK (${files.length} fichier(s), seuil warning)`,
    );
  }
}

if (process.argv[1]?.endsWith("shell-eval.mjs")) {
  main();
}
