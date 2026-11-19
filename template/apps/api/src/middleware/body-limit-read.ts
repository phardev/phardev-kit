function contentLengthTooLarge(lenHdr: string | undefined, maxBytes: number): boolean {
  if (lenHdr === undefined) return false;
  const n = Number(lenHdr);
  return Number.isFinite(n) && n > maxBytes;
}

export function concatUint8(chunks: Uint8Array[]): Uint8Array {
  if (chunks.length === 0) return new Uint8Array(0);
  if (chunks.length === 1) return chunks[0]!;
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

/** Read body stream up to maxBytes; returns null if over limit (reader cancelled). */
export async function readBodyUpToLimit(
  body: ReadableStream<Uint8Array>,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return concatUint8(chunks);
}

export function isContentLengthOverLimit(
  lenHdr: string | undefined,
  maxBytes: number,
): boolean {
  return contentLengthTooLarge(lenHdr, maxBytes);
}