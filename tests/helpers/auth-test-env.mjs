import { randomBytes } from "node:crypto";
import { createAuth } from "../../template/packages/auth/src/index.ts";
import { connectionUrl, LOGIN } from "./db-test.mjs";
import { recordingEvents } from "./sinks-test.mjs";

/** Build env for createAuth against disposable DB (no secret defaults). */
export function authTestEnv() {
  const secret = randomBytes(32).toString("base64url");
  /** 32-byte master key as standard base64 (LocalKeyProvider — no KDF). */
  const fieldKey = randomBytes(32).toString("base64");
  return {
    BETTER_AUTH_SECRET: secret,
    BETTER_AUTH_URL: "https://auth.test.local",
    BETTER_AUTH_TRUSTED_ORIGINS: "https://app.test.local",
    AUTH_DATABASE_URL: connectionUrl(LOGIN.auth),
    AUTH_FIELD_ENCRYPTION_KEY: fieldKey,
  };
}

/**
 * createAuth with required events sink for tests.
 * @param {Omit<import("../../template/packages/auth/src/create-auth.ts").CreateAuthOptions, "events"> & { events?: import("../../template/packages/auth/src/ports.ts").AuthEventSink }} [opts]
 */
export function createTestAuth(opts = {}) {
  const { events, env, ...rest } = opts;
  return createAuth({
    ...rest,
    env: env ?? authTestEnv(),
    events: events ?? recordingEvents(),
  });
}
