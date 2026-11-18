/**
 * Align LOGIN role passwords with this process's resolved password (TCP).
 * Skip when PHARDEV_LOGINS_SYNCED=1 (parent runner already synced — avoid races).
 */
import { LOGIN, resolveTestPassword } from "./env.mjs";
import { adminSql } from "./admin.mjs";

export async function syncLoginPasswords() {
  if (process.env.PHARDEV_LOGINS_SYNCED === "1") {
    return resolveTestPassword();
  }
  const password = resolveTestPassword();
  const lit = `'${password.replaceAll("'", "''")}'`;
  await adminSql(`
ALTER ROLE ${LOGIN.migrator} WITH PASSWORD ${lit};
ALTER ROLE ${LOGIN.app} WITH PASSWORD ${lit};
ALTER ROLE ${LOGIN.lecture} WITH PASSWORD ${lit};
ALTER ROLE ${LOGIN.auth} WITH PASSWORD ${lit};
ALTER ROLE ${LOGIN.worker} WITH PASSWORD ${lit};
ALTER ROLE ${LOGIN.ingest} WITH PASSWORD ${lit};
`);
  return password;
}
