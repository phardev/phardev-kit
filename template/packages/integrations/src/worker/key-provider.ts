import {
  localKeyProviderFromEnv,
  type KeyProvider,
} from "@repo/db";
import { z } from "zod";

const workerCryptoEnv = z.object({
  AUTH_FIELD_ENCRYPTION_KEY: z.string().min(1),
  AUTH_FIELD_ENCRYPTION_KEY_ID: z.string().min(1).optional(),
  AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: z.string().optional(),
});

/** Resolve LocalKeyProvider from AUTH_FIELD_ENCRYPTION_* when present. */
export function resolveWorkerKeyProvider(
  source: NodeJS.ProcessEnv,
  override?: KeyProvider,
): KeyProvider | undefined {
  if (override) return override;
  const cryptoEnv = workerCryptoEnv.safeParse(source);
  if (!cryptoEnv.success) return undefined;
  return localKeyProviderFromEnv({
    currentKeyBase64: cryptoEnv.data.AUTH_FIELD_ENCRYPTION_KEY,
    currentKeyIdRaw: cryptoEnv.data.AUTH_FIELD_ENCRYPTION_KEY_ID,
    previousKeysRaw: cryptoEnv.data.AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS,
  });
}
