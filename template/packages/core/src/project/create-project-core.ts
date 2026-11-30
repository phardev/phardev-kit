import {
  configureAuditExtraMeta,
  createAuditWriter,
  createDb,
  type AuditExtraMetaKeySpec,
  type AuditWriter,
  type KeyProvider,
  type Sql,
} from "@repo/db";
import { createCore } from "../engine/create-core.ts";
import type { CoreLimits } from "../engine/types.ts";
import { defineDemoPing, type DemoPingAction } from "./demo-ping.ts";
import { defineHealth, type HealthAction } from "./health.ts";
import { keyProviderFromProjectEnv, loadProjectEnv } from "./env.ts";
import {
  PROJECT_PERMISSIONS,
  PROJECT_PUBLIC_ACTIONS,
  PROJECT_ROLES,
} from "./permissions.ts";

export type CreateProjectCoreOptions = {
  env?: NodeJS.ProcessEnv;
  db?: Sql;
  audit?: AuditWriter;
  keyProvider?: KeyProvider;
  /** Override createCore limits (ex. kitConfig.timeouts.actionMs). */
  limits?: CoreLimits;
  /**
   * Project audit.meta extras (kitConfig.audit.extraMetaKeys) — #107 / 026.
   * Applied before createCore so insertAuditLog uses the merged allowlist.
   */
  auditExtraMetaKeys?: Readonly<Record<string, AuditExtraMetaKeySpec>>;
};

export type ProjectCoreFacade = {
  db: Sql;
  demoPing: DemoPingAction;
  health: HealthAction;
  close: () => Promise<void>;
};

/**
 * Wire createCore for the web porte d'entrée (ADR-0003).
 * Lives in packages/core so apps/* never import @repo/db.
 */
export function createProjectCore(
  opts: CreateProjectCoreOptions = {},
): ProjectCoreFacade {
  const env = loadProjectEnv(opts.env);
  const ownsDb = opts.db === undefined;
  const db = opts.db ?? createDb(env.DATABASE_URL);
  configureAuditExtraMeta(opts.auditExtraMetaKeys);
  const audit = opts.audit ?? createAuditWriter(db);
  const keyProvider = opts.keyProvider ?? keyProviderFromProjectEnv(env);

  const core = createCore({
    db,
    roles: PROJECT_ROLES,
    permissions: PROJECT_PERMISSIONS,
    publicActions: PROJECT_PUBLIC_ACTIONS,
    audit,
    keyProvider,
    ...(opts.limits ? { limits: opts.limits } : {}),
  });

  return {
    db,
    demoPing: defineDemoPing(core),
    health: defineHealth(core),
    close: async () => {
      if (ownsDb) await db.end({ timeout: 5 });
    },
  };
}
