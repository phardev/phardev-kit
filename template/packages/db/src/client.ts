import postgres from "postgres";
import { requireDatabaseUrl } from "./require-database-url.ts";
import {
  assertTenantContext,
  assertTenantSession,
  type TenantSessionFields,
} from "./tenant-context.ts";

export {
  assertTenantContext,
  assertTenantSession,
  TenantContextError,
  type TenantSessionFields,
} from "./tenant-context.ts";

/**
 * Connection options for RDS / local / CI.
 *
 * - `max` — pool size (default 10). Keep modest behind RDS Proxy (Lot 8).
 * - `prepare` — prepared statements (default true). Set `false` when using
 *   RDS Proxy (session pinning / prepared-statement incompatibilities).
 */
export type CreateDbOptions = {
  max?: number;
  prepare?: boolean;
};

export type Sql = ReturnType<typeof postgres>;
export type TransactionSql = postgres.TransactionSql;

const DEFAULT_MAX = 10;
const DEFAULT_PREPARE = true;

/**
 * Create a postgres.js client. Never log the connection string (may contain secrets).
 * Validates DATABASE_URL here (connect time) — never at module import (KIT-0012).
 * Pass an explicit URL, or omit to read `process.env.DATABASE_URL` (no empty default).
 */
export function createDb(
  connectionString?: string,
  options: CreateDbOptions = {},
): Sql {
  const url =
    connectionString !== undefined
      ? requireDatabaseUrl({ DATABASE_URL: connectionString })
      : requireDatabaseUrl();
  const max = options.max ?? DEFAULT_MAX;
  const prepare = options.prepare ?? DEFAULT_PREPARE;
  return postgres(url, { max, prepare });
}

export type WithTenantFn<T> = (tx: postgres.TransactionSql) => Promise<T>;

/**
 * System / worker path: bind `app.org_id` + `app.role` only.
 * Never sets `app.user_id` (extra args are ignored).
 */
export async function withTenant<T>(
  sql: Sql,
  orgId: string,
  role: string,
  fn: WithTenantFn<T>,
): Promise<T> {
  assertTenantContext(orgId, role);
  const result = await sql.begin(async (tx) => {
    await tx`select set_config('app.org_id', ${orgId}, true)`;
    await tx`select set_config('app.role', ${role}, true)`;
    return fn(tx);
  });
  return result as T;
}

/**
 * Session path: bind org / role / user from session fields only.
 * Sole public API that sets `app.user_id` (F-02: string fields, no cast).
 */
export async function withTenantFromSession<T>(
  sql: Sql,
  session: TenantSessionFields,
  fn: WithTenantFn<T>,
): Promise<T> {
  assertTenantSession(session);
  const result = await sql.begin(async (tx) => {
    await tx`select set_config('app.org_id', ${session.orgId}, true)`;
    await tx`select set_config('app.role', ${session.role}, true)`;
    await tx`select set_config('app.user_id', ${session.userId}, true)`;
    return fn(tx);
  });
  return result as T;
}
