import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LOGIN, repoRoot, resolveTestPassword } from "../../scripts/db-test-env.mjs";

export {
  clearActiveFileDb,
  getActiveDbName,
  setActiveFileDb,
} from "./db-test-active.mjs";
export { connectionUrl } from "./db-test-url.mjs";
export { closeDbHelpers, psqlSuper } from "./db-test-tcp.mjs";
export {
  createCarrierDb,
  psqlAs,
  ROLE_FOR,
  tryPsqlAs,
} from "./db-test-carriers.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
export { LOGIN, repoRoot, resolveTestPassword };
/** @deprecated */
export const requireTestPassword = resolveTestPassword;

/** Path to template tree (for password-scan tests). */
export const templateRoot = resolve(__dirname, "../../template");

export async function syncLoginPasswords() {
  const { syncLoginPasswords: sync } = await import(
    "../../template/.kit/scripts/db-test/sync-logins.mjs"
  );
  return sync();
}
