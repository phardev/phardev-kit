import assert from "node:assert/strict";
import { test } from "node:test";
import { Hono } from "hono";
import { createBodyLimitMiddleware } from "../../template/apps/api/src/middleware/body-limit.ts";
import { createCorsMiddleware } from "../../template/apps/api/src/middleware/cors.ts";
import { createRateLimitMiddleware } from "../../template/apps/api/src/middleware/rate-limit.ts";
import { securityHeaders } from "../../template/apps/api/src/middleware/security-headers.ts";

test("CORS allows listed origin and rejects unknown on OPTIONS", async () => {
  const app = new Hono();
  app.use("*", createCorsMiddleware({ origins: ["https://app.test.local"] }));
  app.get("/x", (c) => c.text("ok"));

  const ok = await app.request("http://localhost/x", {
    headers: { Origin: "https://app.test.local" },
  });
  assert.equal(ok.status, 200);
  assert.equal(
    ok.headers.get("access-control-allow-origin"),
    "https://app.test.local",
  );

  const denied = await app.request("http://localhost/x", {
    method: "OPTIONS",
    headers: { Origin: "https://evil.test" },
  });
  assert.equal(denied.status, 403);
});

test("body limit rejects oversized Content-Length", async () => {
  const app = new Hono();
  app.use("*", createBodyLimitMiddleware(10));
  app.post("/x", (c) => c.text("ok"));
  const res = await app.request("http://localhost/x", {
    method: "POST",
    headers: { "content-length": "99" },
  });
  assert.equal(res.status, 413);
});

test("body limit rejects oversized stream without Content-Length", async () => {
  const app = new Hono();
  app.use("*", createBodyLimitMiddleware(10));
  app.post("/x", async (c) => {
    await c.req.text();
    return c.text("ok");
  });
  const payload = "x".repeat(64);
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(payload));
      controller.close();
    },
  });
  const res = await app.request("http://localhost/x", {
    method: "POST",
    body: stream,
    duplex: "half",
  });
  assert.equal(res.status, 413);
});

test("rate limit returns 429 after max", async () => {
  const app = new Hono();
  app.use("*", createRateLimitMiddleware({ max: 2, windowMs: 60_000 }));
  app.get("/x", (c) => c.text("ok"));
  assert.equal((await app.request("http://localhost/x")).status, 200);
  assert.equal((await app.request("http://localhost/x")).status, 200);
  assert.equal((await app.request("http://localhost/x")).status, 429);
});

test("security headers are set on responses", async () => {
  const app = new Hono();
  app.use("*", securityHeaders);
  app.get("/x", (c) => c.text("ok"));
  const res = await app.request("http://localhost/x");
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.ok(res.headers.get("strict-transport-security"));
  assert.match(res.headers.get("content-security-policy") ?? "", /default-src/);
});
