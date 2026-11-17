import type { MiddlewareHandler } from "hono";

type Bucket = { count: number; resetAt: number };

export type RateLimitOptions = {
  max: number;
  windowMs: number;
};

/** In-process rate limit (no Redis — ADR-0014). Keyed by client IP. */
export function createRateLimitMiddleware(
  opts: RateLimitOptions,
): MiddlewareHandler {
  const buckets = new Map<string, Bucket>();
  return async (c, next) => {
    const ip =
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
      c.req.header("x-real-ip") ||
      "unknown";
    const now = Date.now();
    let bucket = buckets.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + opts.windowMs };
      buckets.set(ip, bucket);
    }
    bucket.count += 1;
    if (bucket.count > opts.max) {
      return c.json({ error: "Too many requests" }, 429);
    }
    await next();
  };
}
