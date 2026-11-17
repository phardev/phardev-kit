import type { MiddlewareHandler } from "hono";

export function createBodyLimitMiddleware(maxBytes: number): MiddlewareHandler {
  return async (c, next) => {
    const len = c.req.header("content-length");
    if (len !== undefined) {
      const n = Number(len);
      if (Number.isFinite(n) && n > maxBytes) {
        return c.json({ error: "Payload too large" }, 413);
      }
    }
    await next();
  };
}
