import type { MiddlewareHandler } from "hono";

/**
 * Enforce max request body size on the bytes actually received.
 * Content-Length is only a fast-path reject; the body stream is always counted
 * (covers chunked transfer / missing Content-Length).
 */
export function createBodyLimitMiddleware(maxBytes: number): MiddlewareHandler {
  return async (c, next) => {
    const lenHdr = c.req.header("content-length");
    if (lenHdr !== undefined) {
      const n = Number(lenHdr);
      if (Number.isFinite(n) && n > maxBytes) {
        return c.json({ error: "Payload too large" }, 413);
      }
    }

    if (!c.req.raw.body) {
      await next();
      return;
    }

    const reader = c.req.raw.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        return c.json({ error: "Payload too large" }, 413);
      }
      chunks.push(value);
    }

    const buffered = concatUint8(chunks);
    c.req.raw = new Request(c.req.raw, {
      body: buffered.byteLength > 0 ? buffered : null,
    });
    await next();
  };
}

function concatUint8(chunks: Uint8Array[]): Uint8Array {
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
