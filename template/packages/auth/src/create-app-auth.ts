import { createAuditWriter, createDb, type Sql } from "@repo/db";
import { z } from "zod";
import type { AuthKitConfig } from "./auth-config.ts";
import { createAuditAuthEventSink } from "./audit-event-sink.ts";
import { createAuth, type AuthFacade, type CreateAuthOptions } from "./create-auth.ts";
import { loadAuthEnv } from "./env.ts";
import { wireAuthIntegrations } from "./wire-integrations.ts";

const appUrlSchema = z.object({
  DATABASE_URL: z.string().min(1),
});

export type CreateAppAuthOptions = {
  env?: NodeJS.ProcessEnv;
  kit?: Partial<AuthKitConfig>;
  email?: CreateAuthOptions["email"];
  leakedPasswords?: CreateAuthOptions["leakedPasswords"];
  keyProvider?: CreateAuthOptions["keyProvider"];
  /** Override default integrations timeout (SES / HIBP). */
  integrationsTimeoutMs?: number;
};

export type AppAuthFacade = AuthFacade & {
  /** App DB used only for audit.audit_log auth events. */
  auditDb: Sql;
};

/**
 * Production wiring for portes d'entrée (web/api).
 * Lives in packages/auth so apps/* never import @repo/db (KIT-0003).
 * SES + HIBP from @repo/integrations when env allows (Lot 6).
 */
export function createAppAuth(opts: CreateAppAuthOptions = {}): AppAuthFacade {
  const source = opts.env ?? process.env;
  const authEnv = loadAuthEnv(source);
  const appUrl = appUrlSchema.safeParse(source);
  if (!appUrl.success) {
    throw new Error("DATABASE_URL is required for createAppAuth (audit sink)");
  }

  const auditDb = createDb(appUrl.data.DATABASE_URL);
  const events = createAuditAuthEventSink({
    audit: createAuditWriter(auditDb),
    subjectHmacKey: authEnv.BETTER_AUTH_SECRET,
  });

  const wireInput: Parameters<typeof wireAuthIntegrations>[0] = {
    env: source,
  };
  if (opts.email !== undefined) wireInput.email = opts.email;
  if (opts.leakedPasswords !== undefined) {
    wireInput.leakedPasswords = opts.leakedPasswords;
  }
  if (opts.integrationsTimeoutMs !== undefined) {
    wireInput.timeoutMs = opts.integrationsTimeoutMs;
  }
  const wired = wireAuthIntegrations(wireInput);

  const createOpts: CreateAuthOptions = { env: source, events };
  if (opts.kit !== undefined) createOpts.kit = opts.kit;
  if (wired.email !== undefined) createOpts.email = wired.email;
  if (wired.leakedPasswords !== undefined) {
    createOpts.leakedPasswords = wired.leakedPasswords;
  }
  if (opts.keyProvider !== undefined) createOpts.keyProvider = opts.keyProvider;

  const facade = createAuth(createOpts);

  return {
    ...facade,
    auditDb,
    close: async () => {
      await facade.close();
      await auditDb.end({ timeout: 5 });
    },
  };
}
