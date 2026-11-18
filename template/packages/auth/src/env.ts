import {
  localKeyProviderFromEnv,
  parseMasterKeyBase64,
  type KeyProvider,
} from "@repo/db";
import { z } from "zod";

const envSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_TRUSTED_ORIGINS: z.string().min(1),
  AUTH_DATABASE_URL: z.string().min(1),
  /** 32 random bytes, standard or url-safe base64 — no passphrase KDF. */
  AUTH_FIELD_ENCRYPTION_KEY: z.string().min(1),
  /** Current master key id (optional → local-v1). */
  AUTH_FIELD_ENCRYPTION_KEY_ID: z.string().min(1).optional(),
  /**
   * Previous masters: comma-separated `keyId:base64`.
   * Absent/empty = none. No default material.
   */
  AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: z.string().optional(),
});

export type AuthEnv = z.infer<typeof envSchema> & {
  trustedOrigins: string[];
};

/** Validate auth secrets at startup — no defaults for secrets (KIT-0012). */
export function loadAuthEnv(
  source: NodeJS.ProcessEnv = process.env,
): AuthEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`auth env invalid or missing: ${keys}`);
  }
  try {
    parseMasterKeyBase64(parsed.data.AUTH_FIELD_ENCRYPTION_KEY);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "invalid master key";
    throw new Error(`AUTH_FIELD_ENCRYPTION_KEY: ${msg}`);
  }
  // Builds + validates previous keys (dupes / overlap / format) at startup.
  keyProviderFromAuthEnv(parsed.data);

  const trustedOrigins = parsed.data.BETTER_AUTH_TRUSTED_ORIGINS.split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (trustedOrigins.length === 0) {
    throw new Error("BETTER_AUTH_TRUSTED_ORIGINS must list at least one origin");
  }
  return { ...parsed.data, trustedOrigins };
}

/** LocalKeyProvider including previousKeys from env. */
export function keyProviderFromAuthEnv(
  env: Pick<
    AuthEnv,
    | "AUTH_FIELD_ENCRYPTION_KEY"
    | "AUTH_FIELD_ENCRYPTION_KEY_ID"
    | "AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS"
  >,
): KeyProvider {
  return localKeyProviderFromEnv({
    currentKeyBase64: env.AUTH_FIELD_ENCRYPTION_KEY,
    currentKeyIdRaw: env.AUTH_FIELD_ENCRYPTION_KEY_ID,
    previousKeysRaw: env.AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS,
  });
}
