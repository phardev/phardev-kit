/**
 * Per-file TEMPLATE clone for kit node:test (KIT-0015).
 * Call useFileDatabase() once at the top of each DB-touching test file.
 * LOGIN passwords are synced once by scripts/run-kit-tests.mjs (shared env).
 */
import { after, before } from "node:test";
import {
  cloneFileDatabase,
  dropFileDatabase,
  fileDbUrl,
} from "../../template/.kit/scripts/db-test/clone.mjs";
import {
  clearActiveFileDb,
  closeDbHelpers,
  resolveTestPassword,
  setActiveFileDb,
} from "./db-test.mjs";

/**
 * Install before/after hooks: clone model → active DB for this file → drop.
 * Unique clone names — safe under --test-isolation=process + concurrency.
 */
export function useFileDatabase() {
  resolveTestPassword();

  /** @type {string | null} */
  let clonedName = null;

  before(async () => {
    const handle = await cloneFileDatabase("kit_f");
    clonedName = handle.name;
    setActiveFileDb(handle.name);
    process.env.PHARDEV_TEST_DB = handle.name;
    process.env.PHARDEV_TEST_CLONE_MS = String(handle.cloneMs);
    process.env.DATABASE_URL = fileDbUrl("app", handle.name);
  });

  after(async () => {
    await closeDbHelpers();
    if (clonedName) {
      const name = clonedName;
      clonedName = null;
      clearActiveFileDb();
      await dropFileDatabase(name);
    } else {
      clearActiveFileDb();
    }
  });
}
