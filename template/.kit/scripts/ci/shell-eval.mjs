#!/usr/bin/env node
/**
 * shellcheck + interdiction d'eval sur variables d'environnement (PA-SEC-08 / #10).
 */
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();

const EVAL_RE =
  /\beval\s+(?:["'`][^"'`]*\$\{?(?:[A-Z_][A-Z0-9_]*|![^}]+)\}?[^"'`]*["'`]|\$\{?[A-Z_][A-Z0-9_]*\}?|\$(?:[A-Z_][A-Z0-9_]*|\{[A-Z_][A-Z0-9_]*\}))/;

/**
 * @param {string} dir
 * @param {string[]} acc
 */
function collectShellFiles(dir, acc = []) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    if (e.name === "node_modules" || e.name === ".git") continue;
    const abs = join(dir, e.name);
    if (e.isDirectory()) collectShellFiles(abs, acc);
    else if (e.isFile() && /\.(sh|bash)$/.test(e.name)) acc.push(abs);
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
    console.log("shell-eval — aucun script .sh (OK)");
  } else {
    // -S error : warnings (SC2034 unused, SC2016 JMESPath AWS) visibles mais non bloquants.
    const sc = spawnSync("shellcheck", ["-x", "-S", "error", ...files], {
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
    console.log(`shell-eval — shellcheck OK (${files.length} fichier(s), seuil error)`);
  }
}

if (process.argv[1]?.endsWith("shell-eval.mjs")) {
  main();
}
