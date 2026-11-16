/**
 * Base modèle : snapshot TEMPLATE of the migrated maintenance DB (KIT-0015).
 */
import { waitReady } from "./bootstrap.mjs";
import { adminRows, adminSql } from "./admin.mjs";
import { DB_NAME, MODEL_DB_NAME, resolveTestPassword } from "./env.mjs";

/** @param {string} ident */
function quoteIdent(ident) {
  if (!/^[a-z_][a-z0-9_]*$/i.test(ident)) {
    throw new Error(`invalid database name: ${ident}`);
  }
  return `"${ident}"`;
}

/**
 * Create model DB from maintenance DB if missing.
 * Caller must have already migrated `DB_NAME`.
 * @returns {Promise<{ created: boolean, name: string }>}
 */
export async function ensureModelDatabase() {
  resolveTestPassword();
  await waitReady(DB_NAME);

  const existing = await adminRows(
    `SELECT 1 FROM pg_database WHERE datname = '${MODEL_DB_NAME}'`,
  );
  if (existing.length > 0) {
    return { created: false, name: MODEL_DB_NAME };
  }

  await adminSql(`
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = '${DB_NAME}'
  AND pid <> pg_backend_pid();
CREATE DATABASE ${quoteIdent(MODEL_DB_NAME)} TEMPLATE ${quoteIdent(DB_NAME)};
`);
  return { created: true, name: MODEL_DB_NAME };
}
