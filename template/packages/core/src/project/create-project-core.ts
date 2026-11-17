import {
  createAuditWriter,
  createDb,
  createLocalKeyProvider,
  parseMasterKeyBase64,
  type AuditWriter,
  type KeyProvider,
  type Sql,
} from "@repo/db";
import { createCore } from "../engine/create-core.ts";
import { defineDemoPing, type DemoPingAction } from "./demo-ping.ts";
import { defineHealth, type HealthAction } from "./health.ts";
import { loadProjectEnv } from "./env.ts";
import {
  PROJECT_PERMISSIONS,
  PROJECT_PUBLIC_ACTIONS,
  PROJECT_ROLES,
} from "./permissions.ts";

const LOCAL_KEY_ID = "local-v1";

export type CreateProjectCoreOptions = {
  env?: NodeJS.ProcessEnv;
  db?: Sql;
  audit?: AuditWriter;
  keyProvider?: KeyProvider;
};

export type ProjectCoreFacade = {
  db: Sql;
  demoPing: DemoPingAction;
  health: HealthAction;
  close: () => Promise<void>;
};

function localKeyFromEnv(masterKeyBase64: string): KeyProvider {
  return createLocalKeyProvider({
    keys: { [LOCAL_KEY_ID]: parseMasterKeyBase64(masterKeyBase64) },
    currentKeyId: LOCAL_KEY_ID,
  });
}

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
  const audit = opts.audit ?? createAuditWriter(db);
  const keyProvider =
    opts.keyProvider ?? localKeyFromEnv(env.AUTH_FIELD_ENCRYPTION_KEY);

  const core = createCore({
    db,
    roles: PROJECT_ROLES,
    permissions: PROJECT_PERMISSIONS,
    publicActions: PROJECT_PUBLIC_ACTIONS,
    audit,
    keyProvider,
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
