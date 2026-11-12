import {
  createDekCache,
  type DekCacheOptions,
} from "./dek-cache.ts";
import {
  formatEnvelope,
  openWithDek,
  parseEnvelope,
  sealWithDek,
} from "./envelope.ts";
import { fieldAad, type SensitiveFieldRef } from "./field-aad.ts";
import type { KeyProvider } from "./key-provider.ts";
import { resolveDecryptDek, resolveEncryptDek } from "./resolve-dek.ts";

/**
 * Envelope encrypt/decrypt with AAD — no sensitive-read audit
 * (auth backup codes, ops tools). Action handlers use createSensitiveCrypto.
 */
export function createEnvelopeCrypto(
  provider: KeyProvider,
  opts: { cache?: DekCacheOptions } = {},
) {
  const cache = createDekCache(opts.cache);
  return {
    async encrypt(plaintext: string, ref: SensitiveFieldRef): Promise<string> {
      const aad = fieldAad(ref);
      const { keyId, dek, wrappedDek } = await resolveEncryptDek(
        provider,
        cache,
      );
      return formatEnvelope({
        keyId,
        wrappedDek,
        payload: sealWithDek(dek, plaintext, aad),
      });
    },
    async decrypt(ciphertext: string, ref: SensitiveFieldRef): Promise<string> {
      const aad = fieldAad(ref);
      const parsed = parseEnvelope(ciphertext);
      const dek = await resolveDecryptDek(
        provider,
        cache,
        parsed.keyId,
        parsed.wrappedDek,
      );
      return openWithDek(dek, parsed.payload, aad);
    },
  };
}
