import postgres from "postgres";
import { z } from "zod";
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

const DEFAULT_MAX = 10;
const DEFAULT_PREPARE = true;

const orgIdSchema = z.uuid();

export class TenantContextError extends Error {
  readonly code = "TENANT_CONTEXT_INVALID";
  constructor(message: string) {
    super(message);
    this.name = "TenantContextError";
  }
}

/**
 * Validate tenant context before any database round-trip.
 * @throws {TenantContextError}
 */
export function assertTenantContext(orgId: string, role: string): void {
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
}

/**
 * Create a postgres.js client. Never log the connection string (may contain secrets).
 */
export function createDb(
  connectionString: string,
  options: CreateDbOptions = {},
): Sql {
  if (!connectionString) {
    throw new Error("createDb: connectionString is required");
  }
  const max = options.max ?? DEFAULT_MAX;
  const prepare = options.prepare ?? DEFAULT_PREPARE;
  return postgres(connectionString, { max, prepare });
}

export type WithTenantFn<T> = (tx: postgres.TransactionSql) => Promise<T>;

/**
 * Open a transaction, bind tenant context with parameterized set_config
 * (never string-concat SET LOCAL — F-03), then run `fn`.
 * Validates orgId (UUID) and role (kit.config appRoles) before any query.
 */
export async function withTenant<T>(
  sql: Sql,
  orgId: string,
  role: string,
  fn: WithTenantFn<T>,
): Promise<T> {
  assertTenantContext(orgId, role);
  // postgres.js types `begin` as UnwrapPromiseArray<T>; cast back to T.
  const result = await sql.begin(async (tx) => {
    await tx`select set_config('app.org_id', ${orgId}, true)`;
    await tx`select set_config('app.role', ${role}, true)`;
    return fn(tx);
  });
  return result as T;
}
