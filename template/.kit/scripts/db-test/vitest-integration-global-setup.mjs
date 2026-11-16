/**
 * Vitest globalSetup: require disposable Postgres + model (KIT-0015).
 * Syncs LOGIN passwords once for all workers (avoid ALTER ROLE races).
 */
import { adminRows } from "./admin.mjs";
import { MODEL_DB_NAME, resolveTestPassword } from "./env.mjs";
import { syncLoginPasswords } from "./sync-logins.mjs";

export default async function globalSetup() {
  resolveTestPassword();
  try {
    const rows = await adminRows(
      `SELECT 1 FROM pg_database WHERE datname = '${MODEL_DB_NAME}'`,
    );
    if (rows.length === 0) {
      throw new Error(
        `db-test: model database ${MODEL_DB_NAME} missing — run pnpm db:test:up first`,
      );
    }
    await syncLoginPasswords();
    process.env.PHARDEV_LOGINS_SYNCED = "1";
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `db-test: Postgres not ready for integration tests (${msg}). Run pnpm db:test:up.`,
    );
  }
}
