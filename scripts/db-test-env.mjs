/**
 * Kit-root re-export — canonical harness lives in template/.kit/scripts/db-test/.
 */
export {
  DB_HOST,
  DB_NAME,
  DB_PORT,
  DB_SUPERUSER,
  LOGIN,
  MODEL_DB_NAME,
  POSTGRES_IMAGE,
  composeFile,
  connectionUrl,
  getComposeFile,
  getDbPort,
  getProjectRoot,
  migrationSqlPaths,
  projectRoot,
  requireTestPassword,
  resolveTestPassword,
} from "../template/.kit/scripts/db-test/env.mjs";

// Back-compat path exports used by older helpers / tests.
import { migrationSqlPaths } from "../template/.kit/scripts/db-test/env.mjs";

const paths = migrationSqlPaths();
export const bootstrapSql = paths[0];
export const authSchemaSql = paths[1];
export const authTablesSql = paths[2];
export const authTwoFactorSql = paths[3];
export const authRateLimitLockoutSql = paths[4];
export const authSession2faSql = paths[5];
export const auditLogSql = paths[6];
export const integrationsWorkerSql = paths[7];

export { repoRoot } from "./db-test-repo-root.mjs";
