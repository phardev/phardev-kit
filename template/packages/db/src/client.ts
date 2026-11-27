import postgres from "postgres";
import { requireDatabaseUrl } from "./require-database-url.ts";
import {
  ADMIN_APP_ROLE,
  assertAdminRoleSession,
  assertTenantContext,
  assertTenantSession,
  type TenantSessionFields,
} from "./tenant-context.ts";
import type { VerifiedSession } from "./verified-session.ts";

export {
  ADMIN_APP_ROLE,
  assertAdminRoleSession,
  assertTenantContext,
  assertTenantSession,
  TenantContextError,
  type TenantSessionFields,
} from "./tenant-context.ts";
export type { VerifiedSession } from "./verified-session.ts";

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
 * Refuses reserved role `admin` — use `withAdminRole` (#91 / 017).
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
 * Sets `app.user_id` from session fields (F-02: string fields, no cast).
 * Refuses reserved role `admin` — use `withAdminRole` (#91 / 017).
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

/**
 * Sole kit path that may bind `app.role=admin` (#91 / kit-proposal 017).
 * Requires a branded `VerifiedSession` whose `role` is `admin` (checked before begin).
 * Sets `app.org_id` / `app.user_id` from that session (F-02 — no free ids).
 * Project helpers (ex. audited admin read) wrap this — never call `withTenant(..., "admin")`.
 */
export async function withAdminRole<T>(
  sql: Sql,
  session: VerifiedSession,
  fn: WithTenantFn<T>,
): Promise<T> {
  assertAdminRoleSession(session);
  const result = await sql.begin(async (tx) => {
    await tx`select set_config('app.org_id', ${session.orgId}, true)`;
    await tx`select set_config('app.role', ${ADMIN_APP_ROLE}, true)`;
    await tx`select set_config('app.user_id', ${session.userId}, true)`;
    return fn(tx);
  });
  return result as T;
}
