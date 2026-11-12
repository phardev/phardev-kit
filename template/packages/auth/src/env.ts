import { parseMasterKeyBase64 } from "@repo/db";
import { z } from "zod";

const envSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_TRUSTED_ORIGINS: z.string().min(1),
  AUTH_DATABASE_URL: z.string().min(1),
  /** 32 random bytes, standard or url-safe base64 — no passphrase KDF. */
  AUTH_FIELD_ENCRYPTION_KEY: z.string().min(1),
});

export type AuthEnv = z.infer<typeof envSchema> & {
  trustedOrigins: string[];
};

/** Validate auth secrets at startup — no defaults (KIT-0012). */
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
  const trustedOrigins = parsed.data.BETTER_AUTH_TRUSTED_ORIGINS.split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (trustedOrigins.length === 0) {
    throw new Error("BETTER_AUTH_TRUSTED_ORIGINS must list at least one origin");
  }
  return { ...parsed.data, trustedOrigins };
}
