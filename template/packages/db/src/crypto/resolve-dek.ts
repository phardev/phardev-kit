import { randomBytes } from "node:crypto";
import {
  wrappedDekCacheKey,
  type DekCache,
} from "./dek-cache.ts";
import type { KeyProvider } from "./key-provider.ts";

const DEK_LEN = 32;

export async function resolveEncryptDek(
  provider: KeyProvider,
  cache: DekCache,
): Promise<{ keyId: string; dek: Uint8Array; wrappedDek: Uint8Array }> {
  const hit = cache.getEncryptDek();
  if (hit) {
    cache.recordEncryptUse();
    return hit;
  }
  const dek = randomBytes(DEK_LEN);
  const wrapped = await provider.wrapDataKey(dek);
  const entry = {
    keyId: wrapped.keyId,
    dek: new Uint8Array(dek),
    wrappedDek: wrapped.wrappedDek,
  };
  cache.putEncryptDek(entry);
  cache.recordEncryptUse();
  return entry;
}

export async function resolveDecryptDek(
  provider: KeyProvider,
  cache: DekCache,
  keyId: string,
  wrappedDek: Uint8Array,
): Promise<Uint8Array> {
  const ck = wrappedDekCacheKey(keyId, wrappedDek);
  const hit = cache.getUnwrapped(ck);
  if (hit) return hit;
  const dek = await provider.unwrapDataKey(keyId, wrappedDek);
  cache.putUnwrapped(ck, dek);
  return dek;
}
