import {
  createLocalKeyProvider,
  parseMasterKeyBase64,
  type KeyProvider,
} from "@repo/db";
import { z } from "zod";

const workerCryptoEnv = z.object({
  AUTH_FIELD_ENCRYPTION_KEY: z.string().min(1),
});

const LOCAL_KEY_ID = "local-v1";

/** Resolve LocalKeyProvider from AUTH_FIELD_ENCRYPTION_KEY when present. */
export function resolveWorkerKeyProvider(
  source: NodeJS.ProcessEnv,
  override?: KeyProvider,
): KeyProvider | undefined {
  if (override) return override;
  const cryptoEnv = workerCryptoEnv.safeParse(source);
  if (!cryptoEnv.success) return undefined;
  return createLocalKeyProvider({
    keys: {
      [LOCAL_KEY_ID]: parseMasterKeyBase64(
        cryptoEnv.data.AUTH_FIELD_ENCRYPTION_KEY,
      ),
    },
    currentKeyId: LOCAL_KEY_ID,
  });
}
