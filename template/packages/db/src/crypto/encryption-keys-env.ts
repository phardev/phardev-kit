import { z } from "zod";
import { InvalidEncryptionKeysEnvError } from "./errors.ts";
import { localKeyProviderFromEnv } from "./local-keys-from-env.ts";
import type { KeyProvider } from "./key-provider.ts";
import { parseMasterKeyBase64 } from "./master-key.ts";
import {
  parsePreviousKeysEnv,
  resolveCurrentKeyId,
} from "./previous-keys.ts";

/**
 * Zod validates content (format, 32-byte size, previous uniqueness / overlap),
 * not only presence (KIT-0012 / PR #50 suivi).
 */
export const encryptionKeysEnvSchema = z
  .object({
    AUTH_FIELD_ENCRYPTION_KEY: z.string().min(1),
    AUTH_FIELD_ENCRYPTION_KEY_ID: z.string().min(1).optional(),
    AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    try {
      parseMasterKeyBase64(data.AUTH_FIELD_ENCRYPTION_KEY);
    } catch (err) {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_FIELD_ENCRYPTION_KEY"],
        message: err instanceof Error ? err.message : "invalid master key",
      });
      return;
    }
    try {
      const currentKeyId = resolveCurrentKeyId(data.AUTH_FIELD_ENCRYPTION_KEY_ID);
      parsePreviousKeysEnv(data.AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS, currentKeyId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "invalid encryption keys";
      const path = /KEY_ID/.test(msg)
        ? (["AUTH_FIELD_ENCRYPTION_KEY_ID"] as const)
        : (["AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS"] as const);
      ctx.addIssue({ code: "custom", path: [...path], message: msg });
    }
  });

export type EncryptionKeysEnv = z.infer<typeof encryptionKeysEnvSchema>;

function pickEncryptionEnv(
  source: NodeJS.ProcessEnv | Record<string, string | undefined>,
): Record<string, string | undefined> {
  return {
    AUTH_FIELD_ENCRYPTION_KEY: source.AUTH_FIELD_ENCRYPTION_KEY,
    AUTH_FIELD_ENCRYPTION_KEY_ID: source.AUTH_FIELD_ENCRYPTION_KEY_ID,
    AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS:
      source.AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS,
  };
}

/**
 * Single env→provider loader for auth, core, worker, integrations.
 * Fail-closed: invalid KEY_ID / previous material → throws.
 */
export function loadEncryptionKeysFromEnv(
  source: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): EncryptionKeysEnv {
  const parsed = encryptionKeysEnvSchema.safeParse(pickEncryptionEnv(source));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path?.length
      ? String(issue.path.join("."))
      : "encryption keys";
    throw new InvalidEncryptionKeysEnvError(
      `${path}: ${issue?.message ?? "invalid"}`,
    );
  }
  return parsed.data;
}

/** Build LocalKeyProvider from already-validated encryption env. */
export function keyProviderFromEncryptionKeysEnv(
  env: EncryptionKeysEnv,
): KeyProvider {
  return localKeyProviderFromEnv({
    currentKeyBase64: env.AUTH_FIELD_ENCRYPTION_KEY,
    currentKeyIdRaw: env.AUTH_FIELD_ENCRYPTION_KEY_ID,
    previousKeysRaw: env.AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS,
  });
}

/** loadEncryptionKeysFromEnv + keyProviderFromEncryptionKeysEnv. */
export function keyProviderFromEnvSource(
  source: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): KeyProvider {
  return keyProviderFromEncryptionKeysEnv(loadEncryptionKeysFromEnv(source));
}
