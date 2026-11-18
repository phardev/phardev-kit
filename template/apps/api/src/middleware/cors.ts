import type { MiddlewareHandler } from "hono";

export type CorsOptions = {
  origins: readonly string[];
};

/** Strict CORS — only origins from env (no wildcard default). */
export function createCorsMiddleware(opts: CorsOptions): MiddlewareHandler {
  const allowed = new Set(opts.origins);
  return async (c, next) => {
    const origin = c.req.header("Origin");
    if (origin && allowed.has(origin)) {
      c.header("Access-Control-Allow-Origin", origin);
      c.header("Vary", "Origin");
      c.header("Access-Control-Allow-Credentials", "true");
      c.header(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, Cookie",
      );
      c.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    }
    if (c.req.method === "OPTIONS") {
      return c.body(null, origin && allowed.has(origin) ? 204 : 403);
    }
    await next();
  };
}
