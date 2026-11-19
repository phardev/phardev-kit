import { createLocalKeyProvider } from "./local-key-provider.ts";
import type { KeyProvider } from "./key-provider.ts";
import { parseMasterKeyBase64 } from "./master-key.ts";
import {
  parsePreviousKeysEnv,
  resolveCurrentKeyId,
} from "./previous-keys.ts";

export type LocalKeysFromEnvInput = {
  currentKeyBase64: string;
  /** AUTH_FIELD_ENCRYPTION_KEY_ID — defaults to local-v1 when absent. */
  currentKeyIdRaw?: string | undefined;
  /** AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS — absent/empty = none. */
  previousKeysRaw?: string | undefined;
};

/** Build LocalKeyProvider from env pieces (validated, no secret defaults). */
export function localKeyProviderFromEnv(
  input: LocalKeysFromEnvInput,
): KeyProvider {
  const currentKeyId = resolveCurrentKeyId(input.currentKeyIdRaw);
  const previous = parsePreviousKeysEnv(input.previousKeysRaw, currentKeyId);
  const keys: Record<string, Uint8Array> = {
    [currentKeyId]: parseMasterKeyBase64(input.currentKeyBase64),
  };
  for (const [id, raw] of Object.entries(previous)) {
    keys[id] = parseMasterKeyBase64(raw);
  }
  return createLocalKeyProvider({ keys, currentKeyId });
}
