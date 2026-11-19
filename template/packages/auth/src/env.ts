import {
  keyProviderFromEncryptionKeysEnv,
  loadEncryptionKeysFromEnv,
  type EncryptionKeysEnv,
  type KeyProvider,
} from "@repo/db";
import { z } from "zod";

const authOnlySchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_TRUSTED_ORIGINS: z.string().min(1),
  AUTH_DATABASE_URL: z.string().min(1),
});

export type AuthEnv = z.infer<typeof authOnlySchema> &
  EncryptionKeysEnv & {
    trustedOrigins: string[];
  };

/** Validate auth secrets at startup — no defaults for secrets (KIT-0012). */
export function loadAuthEnv(
  source: NodeJS.ProcessEnv = process.env,
): AuthEnv {
  const parsed = authOnlySchema.safeParse(source);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`auth env invalid or missing: ${keys}`);
  }
  // Content validation (format, 32-byte size, previous uniqueness) via shared loader.
  const encryption = loadEncryptionKeysFromEnv(source);

  const trustedOrigins = parsed.data.BETTER_AUTH_TRUSTED_ORIGINS.split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (trustedOrigins.length === 0) {
    throw new Error("BETTER_AUTH_TRUSTED_ORIGINS must list at least one origin");
  }
  return { ...parsed.data, ...encryption, trustedOrigins };
}

/** LocalKeyProvider from validated encryption env (shared loader). */
export function keyProviderFromAuthEnv(
  env: EncryptionKeysEnv,
): KeyProvider {
  return keyProviderFromEncryptionKeysEnv(env);
}
