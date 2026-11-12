import { createHash } from "node:crypto";

export type DekCacheOptions = {
  /** Max age of a cached DEK (default 5 minutes). */
  maxAgeMs?: number;
  /** Max seal operations per cached encrypt DEK (default 100). */
  maxUses?: number;
};

export type CachedEncryptDek = {
  keyId: string;
  dek: Uint8Array;
  wrappedDek: Uint8Array;
};

type Timed = { createdAt: number; uses: number };

const DEFAULT_MAX_AGE_MS = 5 * 60_000;
const DEFAULT_MAX_USES = 100;

function stillValid(timed: Timed, maxAgeMs: number, maxUses: number): boolean {
  if (timed.uses >= maxUses) return false;
  return Date.now() - timed.createdAt < maxAgeMs;
}

/** Fingerprint for unwrap cache entries. */
export function wrappedDekCacheKey(
  keyId: string,
  wrappedDek: Uint8Array,
): string {
  const hash = createHash("sha256").update(wrappedDek).digest("base64url");
  return `${keyId}:${hash}`;
}

/** Bounded encrypt-DEK + unwrap caches (ADR-0008 perf). */
export function createDekCache(opts: DekCacheOptions = {}) {
  const maxAgeMs = opts.maxAgeMs ?? DEFAULT_MAX_AGE_MS;
  const maxUses = opts.maxUses ?? DEFAULT_MAX_USES;
  let encryptSlot: (CachedEncryptDek & Timed) | null = null;
  const unwrapMap = new Map<string, { dek: Uint8Array } & Timed>();

  return {
    getEncryptDek(): CachedEncryptDek | null {
      if (!encryptSlot) return null;
      if (!stillValid(encryptSlot, maxAgeMs, maxUses)) {
        encryptSlot = null;
        return null;
      }
      return encryptSlot;
    },
    putEncryptDek(entry: CachedEncryptDek): void {
      encryptSlot = { ...entry, createdAt: Date.now(), uses: 0 };
    },
    recordEncryptUse(): void {
      if (encryptSlot) encryptSlot.uses += 1;
    },
    getUnwrapped(cacheKey: string): Uint8Array | null {
      const hit = unwrapMap.get(cacheKey);
      if (!hit) return null;
      if (!stillValid(hit, maxAgeMs, maxUses)) {
        unwrapMap.delete(cacheKey);
        return null;
      }
      hit.uses += 1;
      return hit.dek;
    },
    putUnwrapped(cacheKey: string, dek: Uint8Array): void {
      unwrapMap.set(cacheKey, { dek, createdAt: Date.now(), uses: 0 });
    },
  };
}

export type DekCache = ReturnType<typeof createDekCache>;
