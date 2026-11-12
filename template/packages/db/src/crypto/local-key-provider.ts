import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import type { KeyProvider } from "./key-provider.ts";

const ALGO = "aes-256-gcm";
const IV_LEN = 12;
const TAG_LEN = 16;
const DEK_LEN = 32;

export type LocalKeyProviderOptions = {
  /** keyId → raw 32-byte master key (already parsed). */
  keys: Readonly<Record<string, Uint8Array>>;
  currentKeyId: string;
};

function assertDek(dek: Uint8Array): void {
  if (dek.byteLength !== DEK_LEN) {
    throw new Error(`data key must be ${DEK_LEN} bytes`);
  }
}

function assertMaster(keyId: string, key: Uint8Array | undefined): Uint8Array {
  if (!key || key.byteLength !== DEK_LEN) {
    throw new Error(`unknown or invalid master key id: ${keyId}`);
  }
  return key;
}

/** AES-GCM wrap of DEKs with a local master key (no passphrase KDF). */
export function createLocalKeyProvider(
  opts: LocalKeyProviderOptions,
): KeyProvider {
  assertMaster(opts.currentKeyId, opts.keys[opts.currentKeyId]);
  for (const [id, key] of Object.entries(opts.keys)) {
    assertMaster(id, key);
  }

  return {
    currentKeyId: () => opts.currentKeyId,
    async wrapDataKey(plaintextDek) {
      assertDek(plaintextDek);
      const master = assertMaster(
        opts.currentKeyId,
        opts.keys[opts.currentKeyId],
      );
      const iv = randomBytes(IV_LEN);
      const cipher = createCipheriv(ALGO, master, iv);
      const enc = Buffer.concat([
        cipher.update(plaintextDek),
        cipher.final(),
      ]);
      const tag = cipher.getAuthTag();
      return {
        keyId: opts.currentKeyId,
        wrappedDek: new Uint8Array(Buffer.concat([iv, tag, enc])),
      };
    },
    async unwrapDataKey(keyId, wrappedDek) {
      const master = assertMaster(keyId, opts.keys[keyId]);
      if (wrappedDek.byteLength < IV_LEN + TAG_LEN + 1) {
        throw new Error("wrapped DEK too short");
      }
      const iv = wrappedDek.subarray(0, IV_LEN);
      const tag = wrappedDek.subarray(IV_LEN, IV_LEN + TAG_LEN);
      const data = wrappedDek.subarray(IV_LEN + TAG_LEN);
      const decipher = createDecipheriv(ALGO, master, iv);
      decipher.setAuthTag(tag);
      return new Uint8Array(
        Buffer.concat([decipher.update(data), decipher.final()]),
      );
    },
  };
}
