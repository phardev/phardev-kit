/**
 * Per-project disposable DB identity (kit-proposal 027 / #108).
 * Port range 54331–54999 — kit self-test keeps :54329.
 * Algorithm must match Copier default for `db_test_port` in copier.yml
 * (`project_name | hash('sha256')` first 8 hex digits).
 */
import { createHash } from "node:crypto";

export const DB_TEST_PORT_MIN = 54331;
export const DB_TEST_PORT_MAX = 54999;
export const DB_TEST_PORT_RANGE =
  DB_TEST_PORT_MAX - DB_TEST_PORT_MIN + 1;

const SLUG_RE = /^[a-z][a-z0-9-]*$/;

/**
 * @param {string} projectName
 */
export function assertProjectSlug(projectName) {
  if (typeof projectName !== "string" || !SLUG_RE.test(projectName)) {
    throw new Error(
      `db-test identity: invalid project slug ${JSON.stringify(projectName)} (expected /^[a-z][a-z0-9-]*$/)`,
    );
  }
  return projectName;
}

/**
 * Stable host port in 54331–54999 from project slug (sha256, first 8 hex).
 * @param {string} projectName
 */
export function deriveDbTestPort(projectName) {
  assertProjectSlug(projectName);
  const hex = createHash("sha256")
    .update(projectName, "utf8")
    .digest("hex")
    .slice(0, 8);
  const n = Number.parseInt(hex, 16) % DB_TEST_PORT_RANGE;
  return DB_TEST_PORT_MIN + n;
}

/**
 * @param {string} projectName
 */
export function deriveDbTestContainerName(projectName) {
  assertProjectSlug(projectName);
  return `${projectName}-db-test`;
}

/**
 * Exclusive ci:local lock directory name under os.tmpdir().
 * @param {string} projectName
 */
export function deriveCiLocalLockDirName(projectName) {
  assertProjectSlug(projectName);
  return `phardev-ci-local-${projectName}.lock.d`;
}
