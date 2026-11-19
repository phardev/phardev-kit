import type { MiddlewareHandler } from "hono";
import { isContentLengthOverLimit, readBodyUpToLimit } from "./body-limit-read.ts";

/**
 * Enforce max request body size on the bytes actually received.
 * Content-Length is only a fast-path reject; the body stream is always counted
 * (covers chunked transfer / missing Content-Length).
 */
export function createBodyLimitMiddleware(maxBytes: number): MiddlewareHandler {
  return async (c, next) => {
    if (isContentLengthOverLimit(c.req.header("content-length"), maxBytes)) {
      return c.json({ error: "Payload too large" }, 413);
    }

    if (!c.req.raw.body) {
      await next();
      return;
    }

    const buffered = await readBodyUpToLimit(c.req.raw.body, maxBytes);
    if (buffered === null) {
      return c.json({ error: "Payload too large" }, 413);
    }

    c.req.raw = new Request(c.req.raw, {
      body: buffered.byteLength > 0 ? buffered : null,
    });
    await next();
  };
}