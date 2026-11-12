import { randomBytes } from "node:crypto";
import { connectionUrl, LOGIN } from "./db-test.mjs";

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
