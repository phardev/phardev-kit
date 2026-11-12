import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isAllowedWebAuthPath,
  toWebAuthHandlers,
  webAuthRelativePath,
} from "../../template/packages/auth/src/index.ts";

test("webAuthRelativePath strips /api/auth mount", () => {
  assert.equal(
    webAuthRelativePath("http://app.test/api/auth/sign-in/email"),
    "/sign-in/email",
  );
  assert.equal(
    webAuthRelativePath("http://app.test/api/auth/sign-up/email"),
    "/sign-up/email",
  );
});

test("allowlist covers login session 2FA reset verify invite set-active", () => {
  for (const path of [
    "/sign-in/email",
    "/sign-out",
    "/get-session",
    "/two-factor/verify-totp",
    "/request-password-reset",
    "/reset-password",
    "/reset-password/token-abc",
    "/verify-email",
    "/send-verification-email",
    "/organization/accept-invitation",
    "/organization/set-active",
  ]) {
    assert.equal(isAllowedWebAuthPath(path), true, path);
  }
});

test("Better Auth route outside allowlist is refused", () => {
  assert.equal(isAllowedWebAuthPath("/sign-up/email"), false);
  assert.equal(isAllowedWebAuthPath("/organization/create"), false);
  assert.equal(isAllowedWebAuthPath("/admin/impersonate"), false);
});

test("toWebAuthHandlers returns 404 for non-allowlisted route", async () => {
  const handlers = toWebAuthHandlers(
    /** @type {any} */ ({
      auth: {
        handler: async () => new Response("reached", { status: 200 }),
      },
    }),
  );
  const blocked = await handlers.POST(
    new Request("http://app.test/api/auth/sign-up/email", { method: "POST" }),
  );
  assert.equal(blocked.status, 404);
  assert.equal(await blocked.text(), "");

  const allowed = await handlers.POST(
    new Request("http://app.test/api/auth/sign-in/email", { method: "POST" }),
  );
  assert.equal(allowed.status, 200);
  assert.equal(await allowed.text(), "reached");
});
