import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { assertStrictScriptCsp } from "../../template/apps/web/src/security/csp.ts";
import { requiredSecurityHeaderNames } from "../../template/apps/web/src/security/headers.ts";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { startWebServer } from "../helpers/web-server.mjs";

resolveTestPassword();

/** @type {Awaited<ReturnType<typeof startWebServer>> | null} */
let server = null;

before(async () => {
  await syncLoginPasswords();
  server = await startWebServer({
    env: { WEB_COMFORT_REDIRECTS: "0" },
  });
});

after(async () => {
  if (server) await server.stop();
  await closeDbHelpers();
});

test("HTTP response includes required security headers and strict CSP", async () => {
  assert.ok(server);
  const res = await fetch(`${server.baseUrl}/login`);
  assert.equal(res.status, 200);

  for (const name of requiredSecurityHeaderNames()) {
    assert.ok(res.headers.get(name), `missing header: ${name}`);
  }

  const csp = res.headers.get("content-security-policy");
  assert.ok(csp);
  assertStrictScriptCsp(csp);
  assert.match(csp, /nonce-/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /strict-dynamic/);
  assert.match(res.headers.get("strict-transport-security") ?? "", /max-age=/);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.ok(res.headers.get("referrer-policy"));
  assert.ok(res.headers.get("permissions-policy"));
  assert.equal(res.headers.get("x-powered-by"), null);
});

test("F-01: protected /demo without session refused when comfort redirects off", async () => {
  assert.ok(server);
  const res = await fetch(`${server.baseUrl}/demo`, { redirect: "manual" });
  assert.notEqual(res.status, 307);
  assert.notEqual(res.status, 302);
  const location = res.headers.get("location");
  if (location) assert.doesNotMatch(location, /\/login/);
  assert.equal(res.status, 401);
});

test("two successive responses use distinct CSP nonces", async () => {
  assert.ok(server);
  const a = await fetch(`${server.baseUrl}/login`);
  const b = await fetch(`${server.baseUrl}/login`);
  const cspA = a.headers.get("content-security-policy") ?? "";
  const cspB = b.headers.get("content-security-policy") ?? "";
  const nonceA = cspA.match(/'nonce-([^']+)'/)?.[1];
  const nonceB = cspB.match(/'nonce-([^']+)'/)?.[1];
  assert.ok(nonceA, "first response nonce");
  assert.ok(nonceB, "second response nonce");
  assert.notEqual(nonceA, nonceB);
});

test("Better Auth route outside allowlist returns 404", async () => {
  assert.ok(server);
  const res = await fetch(`${server.baseUrl}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  assert.equal(res.status, 404);
});

test("ui-lab is unavailable in production (dev-only lab)", async () => {
  assert.ok(server);
  const res = await fetch(`${server.baseUrl}/ui-lab`);
  assert.equal(res.status, 404);
});

test("HTTP CSP includes style-src-attr without weakening script-src", async () => {
  assert.ok(server);
  const res = await fetch(`${server.baseUrl}/login`);
  assert.equal(res.status, 200);
  const csp = res.headers.get("content-security-policy") ?? "";
  assert.match(csp, /style-src-attr 'unsafe-inline'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-eval/);
});
