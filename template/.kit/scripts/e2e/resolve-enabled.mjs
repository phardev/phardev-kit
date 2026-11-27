/**
 * Lit `kitConfig.e2e.enabled` (défaut true). CLI : écrit `enabled=true|false`
 * pour `$GITHUB_OUTPUT` (job e2e-smoke — check requis, jamais skip silencieux).
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * @param {string} src
 * @returns {boolean}
 */
export function parseE2eEnabledFromSource(src) {
  const block = src.match(/e2e\s*:\s*\{([\s\S]*?)\}/);
  if (!block) return true;
  const m = block[1].match(/\benabled\s*:\s*(true|false)\b/);
  if (!m) return true;
  return m[1] === "true";
}

/**
 * @param {string} [projectRoot]
 * @returns {Promise<boolean>}
 */
export async function isE2eEnabled(projectRoot) {
  const root =
    projectRoot ??
    resolve(__dirname, "../../..");
  const candidates = ["kit.config.mjs", "kit.config.js", "kit.config.ts"];
  for (const name of candidates) {
    const path = join(root, name);
    if (!existsSync(path)) continue;
    if (name.endsWith(".ts")) {
      return parseE2eEnabledFromSource(readFileSync(path, "utf8"));
    }
    const mod = await import(pathToFileURL(path).href);
    const cfg = mod.kitConfig ?? mod.default;
    if (cfg?.e2e?.enabled === false) return false;
    return true;
  }
  return true;
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const enabled = await isE2eEnabled();
  process.stdout.write(`enabled=${enabled ? "true" : "false"}\n`);
}
