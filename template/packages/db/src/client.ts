import postgres from "postgres";
import { z } from "zod";
import { requireDatabaseUrl } from "./require-database-url.ts";
import { getAppRoles, isAppRole } from "./roles.ts";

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

const orgIdSchema = z.uuid();
const userIdSchema = z.uuid();

export class TenantContextError extends Error {
  readonly code = "TENANT_CONTEXT_INVALID";
  constructor(message: string) {
    super(message);
    this.name = "TenantContextError";
  }
}

/**
 * Validate tenant context before any database round-trip.
 * When `userId` is provided (verified session), it must be a UUID.
 * System / worker paths omit `userId` — `app.user_id` stays unset.
 * @throws {TenantContextError}
 */
export function assertTenantContext(
  orgId: string,
  role: string,
  userId?: string,
): void {
  const parsed = orgIdSchema.safeParse(orgId);
  if (!parsed.success) {
    throw new TenantContextError(
      "withTenant: orgId must be a valid UUID (rejected before any database query)",
    );
  }
  const roles = getAppRoles();
  if (!isAppRole(role)) {
    throw new TenantContextError(
      `withTenant: role must be one of: ${roles.join(", ")} (rejected before any database query)`,
    );
  }
  if (userId !== undefined) {
    const userParsed = userIdSchema.safeParse(userId);
    if (!userParsed.success) {
      throw new TenantContextError(
        "withTenant: userId must be a valid UUID (rejected before any database query)",
      );
    }
  }
}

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
 * Open a transaction, bind tenant context with parameterized set_config
 * (never string-concat SET LOCAL — F-03), then run `fn`.
 * Validates orgId (UUID) and role (kit.config appRoles) before any query.
 *
 * Pass `userId` (plain UUID string from a verified session — not a
 * `VerifiedSession` cast, F-02) to also set `app.user_id`. Omit for
 * system / worker paths without a user; the GUC stays empty.
 */
export async function withTenant<T>(
  sql: Sql,
  orgId: string,
  role: string,
  fn: WithTenantFn<T>,
  userId?: string,
): Promise<T> {
  assertTenantContext(orgId, role, userId);
  // postgres.js types `begin` as UnwrapPromiseArray<T>; cast back to T.
  const result = await sql.begin(async (tx) => {
    await tx`select set_config('app.org_id', ${orgId}, true)`;
    await tx`select set_config('app.role', ${role}, true)`;
    if (userId !== undefined) {
      await tx`select set_config('app.user_id', ${userId}, true)`;
    }
    return fn(tx);
  });
  return result as T;
}
