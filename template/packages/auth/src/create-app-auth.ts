import { createAuditWriter, createDb, type Sql } from "@repo/db";
import { z } from "zod";
import type { AuthKitConfig } from "./auth-config.ts";
import { createAuditAuthEventSink } from "./audit-event-sink.ts";
import { createAuth, type AuthFacade, type CreateAuthOptions } from "./create-auth.ts";
import { loadAuthEnv } from "./env.ts";

const appUrlSchema = z.object({
  DATABASE_URL: z.string().min(1),
});

export type CreateAppAuthOptions = {
  env?: NodeJS.ProcessEnv;
  kit?: Partial<AuthKitConfig>;
  email?: CreateAuthOptions["email"];
  leakedPasswords?: CreateAuthOptions["leakedPasswords"];
  keyProvider?: CreateAuthOptions["keyProvider"];
};

export type AppAuthFacade = AuthFacade & {
  /** App DB used only for audit.audit_log auth events. */
  auditDb: Sql;
};

/**
 * Production wiring for portes d'entrée (web/api).
 * Lives in packages/auth so apps/* never import @repo/db (KIT-0003).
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

  const createOpts: CreateAuthOptions = { env: source, events };
  if (opts.kit !== undefined) createOpts.kit = opts.kit;
  if (opts.email !== undefined) createOpts.email = opts.email;
  if (opts.leakedPasswords !== undefined) {
    createOpts.leakedPasswords = opts.leakedPasswords;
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
