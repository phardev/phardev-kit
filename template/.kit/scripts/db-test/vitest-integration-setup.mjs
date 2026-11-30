/**
 * Vitest setupFiles: one TEMPLATE clone per test file (KIT-0015).
 * LOGIN passwords synced once in globalSetup (PHARDEV_LOGINS_SYNCED).
 */
import { afterAll, beforeAll } from "vitest";
import { cloneFileDatabase, dropFileDatabase, fileDbUrl } from "./clone.mjs";
import { resolveTestPassword } from "./env.mjs";

/** @type {{ name: string, cloneMs: number } | null} */
let handle = null;

beforeAll(async () => {
  resolveTestPassword();
  handle = await cloneFileDatabase("kit_f");
  process.env.DATABASE_URL = fileDbUrl("app", handle.name);
  // auth role — login_lockout / Better Auth paths (#109 / 028)
  process.env.AUTH_DATABASE_URL = fileDbUrl("auth", handle.name);
  process.env.PHARDEV_TEST_DB = handle.name;
  process.env.PHARDEV_TEST_CLONE_MS = String(handle.cloneMs);
  console.info(
    `[db-test] clone ${handle.name} in ${handle.cloneMs.toFixed(1)}ms`,
  );
});

afterAll(async () => {
  if (!handle) return;
  const name = handle.name;
  handle = null;
  await dropFileDatabase(name);
});
