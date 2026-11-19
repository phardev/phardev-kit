/** Allowlisted envelope columns eligible for re-encrypt (identifiers only). */
export type ReencryptTarget = {
  schema: string;
  table: string;
  column: string;
  idColumn: string;
};

const IDENT = /^[a-z_][a-z0-9_]*$/i;

export function assertSqlIdent(name: string): string {
  if (!IDENT.test(name)) {
    throw new Error(`invalid SQL identifier: ${name}`);
  }
  return name;
}

/** App tables the worker role can UPDATE (Lot 6 grants). */
export const WORKER_REENCRYPT_TARGETS: readonly ReencryptTarget[] = [
  {
    schema: "app",
    table: "outbox",
    column: "payload",
    idColumn: "id",
  },
  {
    schema: "app",
    table: "inbound_event",
    column: "raw_body",
    idColumn: "id",
  },
];

/** Auth backup codes — requires auth_svc / migrator, not worker. */
export const AUTH_BACKUP_REENCRYPT_TARGET: ReencryptTarget = {
  schema: "auth",
  table: "two_factor",
  column: "backup_codes",
  idColumn: "user_id",
};
