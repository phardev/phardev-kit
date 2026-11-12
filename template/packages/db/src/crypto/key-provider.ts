/** Master-key port for envelope encryption (ADR-0008). */

export type WrappedDataKey = {
  keyId: string;
  wrappedDek: Uint8Array;
};

export type KeyProvider = {
  /** Version id of the current master key (stored with each ciphertext). */
  currentKeyId(): string;
  wrapDataKey(plaintextDek: Uint8Array): Promise<WrappedDataKey>;
  unwrapDataKey(keyId: string, wrappedDek: Uint8Array): Promise<Uint8Array>;
};
