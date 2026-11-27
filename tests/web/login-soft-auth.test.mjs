/**
 * Soft-auth destinations for /login and /login/two-factor (#90).
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resolveLoginDestination,
  resolveTwoFactorDestination,
} from "../../template/apps/web/src/server/login-soft-auth.ts";

const empty = new Headers();

/** @param {{ needs2fa?: boolean; verified?: boolean }} flags */
function deps(flags = {}) {
  return {
    needsTwoFactorScreen: async () => flags.needs2fa === true,
    getVerifiedSession: async () =>
      flags.verified === true ? { userId: "u" } : null,
  };
}

test("/login: pas de session → formulaire (login)", async () => {
  assert.equal(await resolveLoginDestination(deps(), empty), "login");
});

test("/login: 2FA requise non validée → two-factor", async () => {
  assert.equal(
    await resolveLoginDestination(deps({ needs2fa: true }), empty),
    "two-factor",
  );
});

test("/login: session complète → demo", async () => {
  assert.equal(
    await resolveLoginDestination(deps({ verified: true }), empty),
    "demo",
  );
});

test("/login/two-factor: session complète → demo", async () => {
  assert.equal(
    await resolveTwoFactorDestination(deps({ verified: true }), empty),
    "demo",
  );
});

test("/login/two-factor: 2FA pending → stay (two-factor)", async () => {
  assert.equal(
    await resolveTwoFactorDestination(deps({ needs2fa: true }), empty),
    "two-factor",
  );
});

test("/login/two-factor: sans session → login", async () => {
  assert.equal(await resolveTwoFactorDestination(deps(), empty), "login");
});
