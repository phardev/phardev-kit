/**
 * Detect host-port clashes for disposable db-test (#108 / kit-proposal 027).
 * Own container already listening = OK (idempotent db:test:up) — #117 / 031.
 */
import { spawnSync } from "node:child_process";

/**
 * @param {string} dockerPsStdout `docker ps --format '{{.Names}}\t{{.Ports}}'`
 * @param {string|number} port
 * @returns {string[]} container names publishing this host port
 */
export function findContainersPublishingPort(dockerPsStdout, port) {
  const needle = `:${String(port)}->`;
  const names = [];
  for (const line of String(dockerPsStdout).split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const tab = trimmed.indexOf("\t");
    const name = tab === -1 ? trimmed : trimmed.slice(0, tab);
    const ports = tab === -1 ? "" : trimmed.slice(tab + 1);
    if (ports.includes(needle)) names.push(name);
  }
  return names;
}

/**
 * @param {{
 *   port: string|number,
 *   holders: string[],
 *   wantedContainer: string,
 * }} opts
 */
export function formatPortConflictMessage({ port, holders, wantedContainer }) {
  const who =
    holders.length > 0
      ? `par le(s) conteneur(s) : ${holders.join(", ")}`
      : "par un autre processus sur cette machine";
  return [
    `db:test:up — le port hôte ${port} est déjà pris ${who}.`,
    `Conteneur demandé : ${wantedContainer}.`,
    "Pour continuer : `export PHARDEV_DB_TEST_PORT=<port-libre>` puis `pnpm db:test:up`,",
    "ou change la réponse Copier `db_test_port` (puis `pnpm db:test:up`).",
  ].join(" ");
}

/**
 * @param {string|number} port
 * @param {string} wantedContainer
 * @param {{ spawnSyncFn?: typeof spawnSync }} [opts]
 * @returns {string|null} error message or null if free / only our container
 */
export function checkDbTestPortConflict(
  port,
  wantedContainer,
  opts = {},
) {
  const spawn = opts.spawnSyncFn ?? spawnSync;
  const result = spawn(
    "docker",
    ["ps", "--format", "{{.Names}}\t{{.Ports}}"],
    { encoding: "utf8" },
  );
  const publishing = findContainersPublishingPort(result.stdout || "", port);
  const foreign = publishing.filter((name) => name !== wantedContainer);
  if (foreign.length > 0) {
    return formatPortConflictMessage({
      port,
      holders: foreign,
      wantedContainer,
    });
  }
  // Wanted container already publishes this port — idempotent / ready.
  if (publishing.includes(wantedContainer)) {
    return null;
  }
  // No Docker holder — best-effort via lsof (macOS/Linux) for non-Docker listeners.
  const lsof = spawn(
    "lsof",
    ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN"],
    { encoding: "utf8" },
  );
  if (lsof.status === 0 && (lsof.stdout || "").trim()) {
    return formatPortConflictMessage({
      port,
      holders: [],
      wantedContainer,
    });
  }
  return null;
}
