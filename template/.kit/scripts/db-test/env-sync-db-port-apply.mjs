/**
 * Apply disposable DB port/container sync to .env line arrays.
 */
import { rewritePostgresUrlPort } from "./env-sync-db-port-url.mjs";

function lineKey(line) {
  if (!line || line.startsWith("#")) return null;
  const i = line.indexOf("=");
  return i < 1 ? null : line.slice(0, i);
}

function syncUrlLine(key, value, port, changes) {
  const rewritten = rewritePostgresUrlPort(value, port);
  if (rewritten === value) return `${key}=${value}`;
  changes.push(`${key}: port → ${port}`);
  return `${key}=${rewritten}`;
}

function syncWantedLine(key, value, wanted, changes) {
  if (!(key in wanted) || value === wanted[key]) return `${key}=${value}`;
  changes.push(`${key}: ${value || "(vide)"} → ${wanted[key]}`);
  return `${key}=${wanted[key]}`;
}

function appendMissing(next, seen, wanted, changes) {
  for (const [key, val] of Object.entries(wanted)) {
    if (seen.has(key)) continue;
    changes.push(`${key}: (ajout) → ${val}`);
    next.push(`${key}=${val}`);
  }
}

/**
 * @param {string[]} lines
 * @param {string} port
 * @param {string} container
 */
export function applySync(lines, port, container) {
  const wanted = {
    PHARDEV_DB_TEST_PORT: port,
    PHARDEV_DB_TEST_CONTAINER: container,
  };
  const seen = new Set();
  const changes = [];
  const next = lines.map((line) => {
    const key = lineKey(line);
    if (!key) return line;
    seen.add(key);
    const value = line.slice(line.indexOf("=") + 1);
    if (key === "DATABASE_URL" || key === "AUTH_DATABASE_URL") {
      return syncUrlLine(key, value, port, changes);
    }
    return syncWantedLine(key, value, wanted, changes);
  });
  appendMissing(next, seen, wanted, changes);
  return { lines: next, changes };
}
