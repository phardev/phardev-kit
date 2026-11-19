import assert from "node:assert/strict";
import { test } from "node:test";
import {
  InvalidEncryptionKeysEnvError,
  generateMasterKeyBase64,
} from "../../template/packages/db/src/crypto/index.ts";
import { loadAuthEnv } from "../../template/packages/auth/src/env.ts";

function baseEnv(extra = {}) {
  return {
    BETTER_AUTH_SECRET: "x".repeat(32),
    BETTER_AUTH_URL: "http://localhost:3000",
    BETTER_AUTH_TRUSTED_ORIGINS: "http://localhost:3000",
    AUTH_DATABASE_URL: "postgres://localhost/db",
    AUTH_FIELD_ENCRYPTION_KEY: generateMasterKeyBase64(),
    ...extra,
  };
}

test("loadAuthEnv: previous keys format invalide → refus démarrage", () => {
  assert.throws(
    () =>
      loadAuthEnv(
        baseEnv({ AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: "bad" }),
      ),
    (err) =>
      err instanceof InvalidEncryptionKeysEnvError ||
      (err instanceof Error && /PREVIOUS_KEYS|expected keyId/i.test(err.message)),
  );
});

test("loadAuthEnv: keyId en double → refus démarrage", () => {
  const k = generateMasterKeyBase64();
  assert.throws(
    () =>
      loadAuthEnv(
        baseEnv({
          AUTH_FIELD_ENCRYPTION_KEY_ID: "local-v2",
          AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: `v1:${k},v1:${k}`,
        }),
      ),
    /duplicate keyId/,
  );
});

test("loadAuthEnv: clé courante aussi dans previous → refus démarrage", () => {
  const k = generateMasterKeyBase64();
  assert.throws(
    () =>
      loadAuthEnv(
        baseEnv({
          AUTH_FIELD_ENCRYPTION_KEY_ID: "local-v2",
          AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: `local-v2:${k}`,
        }),
      ),
    /must not appear in previous/,
  );
});

test("loadAuthEnv: previous keys valides → OK", () => {
  const prev = generateMasterKeyBase64();
  const env = loadAuthEnv(
    baseEnv({
      AUTH_FIELD_ENCRYPTION_KEY_ID: "local-v2",
      AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: `local-v1:${prev}`,
    }),
  );
  assert.equal(env.AUTH_FIELD_ENCRYPTION_KEY_ID, "local-v2");
});

test("loadAuthEnv: KEY_ID courant invalide → refus démarrage", () => {
  assert.throws(
    () =>
      loadAuthEnv(
        baseEnv({ AUTH_FIELD_ENCRYPTION_KEY_ID: "bad id!" }),
      ),
    (err) =>
      err instanceof InvalidEncryptionKeysEnvError ||
      (err instanceof Error && /KEY_ID|invalid format/i.test(err.message)),
  );
});

test("loadAuthEnv: clé précédente mauvaise taille → refus démarrage", () => {
  const short = Buffer.from("too-short").toString("base64");
  assert.throws(
    () =>
      loadAuthEnv(
        baseEnv({
          AUTH_FIELD_ENCRYPTION_KEY_ID: "local-v2",
          AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: `local-v1:${short}`,
        }),
      ),
    /32 bytes|PREVIOUS_KEYS/,
  );
});

test("loadAuthEnv: keyId précédent mal formé → refus démarrage", () => {
  const k = generateMasterKeyBase64();
  assert.throws(
    () =>
      loadAuthEnv(
        baseEnv({
          AUTH_FIELD_ENCRYPTION_KEY_ID: "local-v2",
          AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: `: ${k}`,
        }),
      ),
    /expected keyId|PREVIOUS_KEYS/,
  );
});
