import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import type { KeyProvider } from "@repo/db";
import { betterAuth } from "better-auth";
import {
  defaultAuthKitConfig,
  type AuthKitConfig,
} from "./auth-config.ts";
import { assertAuthKitConfig } from "./assert-auth-kit-config.ts";
import { coreAuthOptions } from "./better-auth-options.ts";
import { createAuthDb, type AuthDb } from "./create-auth-db.ts";
import { keyProviderFromAuthEnv, loadAuthEnv, type AuthEnv } from "./env.ts";
import { getVerifiedSession } from "./get-verified-session.ts";
import { needsTwoFactorScreen } from "./needs-two-factor-screen.ts";
import { authPlugins } from "./plugins.ts";
import type {
  AuthEventSink,
  EmailSender,
  LeakedPasswordChecker,
} from "./ports.ts";

export type CreateAuthOptions = {
  env?: NodeJS.ProcessEnv;
  kit?: Partial<AuthKitConfig>;
  /** Required — no silent no-op sink. */
  events: AuthEventSink;
  email?: EmailSender | undefined;
  leakedPasswords?: LeakedPasswordChecker | undefined;
  /** Override KeyProvider (tests); default LocalKeyProvider from env. */
  keyProvider?: KeyProvider | undefined;
};

/** Facade — `auth` kept structural (BA generics explode with plugins). */
export type AuthFacade = {
  // Better Auth instance (plugins widen api); structural use in apps/tests.
  auth: any;
  authDb: AuthDb;
  env: AuthEnv;
  kit: AuthKitConfig;
  keyProvider: KeyProvider;
  telemetryEnabled: false;
  /** TOTP at-rest key is BA secret (écart); backups use KeyProvider. */
  totpUsesBetterAuthSecret: true;
  getVerifiedSession: (headers: Headers) => ReturnType<typeof getVerifiedSession>;
  /** Soft-auth: role gated for 2FA and session not yet complete (#90). */
  needsTwoFactorScreen: (
    headers: Headers,
  ) => ReturnType<typeof needsTwoFactorScreen>;
  close: () => Promise<void>;
};

export function createAuth(opts: CreateAuthOptions): AuthFacade {
  if (!opts.events) {
    throw new Error("createAuth: events (AuthEventSink) is required");
  }
  const env = loadAuthEnv(opts.env);
  const kit: AuthKitConfig = { ...defaultAuthKitConfig, ...opts.kit };
  assertAuthKitConfig(kit);
  const authDb = createAuthDb(env.AUTH_DATABASE_URL);
  const keyProvider = opts.keyProvider ?? keyProviderFromAuthEnv(env);
  const email = opts.email;
  const auth = betterAuth({
    ...coreAuthOptions(env, kit, email, opts.events, opts.env ?? process.env),
    database: drizzleAdapter(authDb.db, {
      provider: "pg",
      schema: authDb.schema,
    }),
    plugins: authPlugins({
      kit,
      authDb,
      keyProvider,
      email,
      events: opts.events,
      leaked: opts.leakedPasswords,
      subjectHmacKey: env.BETTER_AUTH_SECRET,
    }),
  });
  return {
    auth,
    authDb,
    env,
    kit,
    keyProvider,
    telemetryEnabled: false,
    totpUsesBetterAuthSecret: true,
    getVerifiedSession: (headers) =>
      getVerifiedSession(
        auth as Parameters<typeof getVerifiedSession>[0],
        authDb,
        headers,
        kit,
        opts.events,
      ),
    needsTwoFactorScreen: (headers) =>
      needsTwoFactorScreen(
        auth as Parameters<typeof needsTwoFactorScreen>[0],
        authDb,
        headers,
        kit,
      ),
    close: async () => {
      await authDb.client.end({ timeout: 5 });
    },
  };
}
