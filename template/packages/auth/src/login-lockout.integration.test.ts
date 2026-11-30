/**
 * Login lockout proofs for generated projects (#109 / 028).
 * Runs via project `ci:local` when packages/auth or packages/db is touched.
 * No PII in assertions — fingerprint / counts only.
 */
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { defaultAuthKitConfig } from "./auth-config.ts";
import {
  clearLoginFailures,
  purgeStaleLoginLockouts,
  recordLoginFailure,
} from "./login-lockout.ts";
import { subjectFingerprint } from "./subject-fingerprint.ts";

/** Async barrier — all N callers resume together. */
function createBarrier(n: number) {
  let count = 0;
  const waiting: Array<() => void> = [];
  return function arrive() {
    return new Promise<void>((resolve) => {
      count += 1;
      waiting.push(resolve);
      if (count === n) {
        for (const resume of waiting.splice(0)) resume();
      }
    });
  };
}

describe("login-lockout (project integration)", () => {
  const EMAIL = "lockout-project@test.local";
  /** 32-byte key as base64 — same shape as BETTER_AUTH_SECRET. */
  const hmacKey = randomBytes(32).toString("base64");

  /** @type {ReturnType<typeof postgres> | null} */
  let sql: ReturnType<typeof postgres> | null = null;

  beforeAll(() => {
    const url = process.env.AUTH_DATABASE_URL;
    if (!url) {
      throw new Error("AUTH_DATABASE_URL missing — integration setup failed");
    }
    sql = postgres(url, { max: 1 });
  });

  afterAll(async () => {
    if (sql) await sql.end({ timeout: 5 });
  });

  function deps(overrides: Partial<typeof defaultAuthKitConfig> = {}) {
    if (!sql) throw new Error("sql not ready");
    return {
      authDb: { client: sql },
      kit: { ...defaultAuthKitConfig, ...overrides },
      subjectHmacKey: hmacKey,
    };
  }

  test("login_lockout stores fingerprint only — no plaintext email column", async () => {
    if (!sql) throw new Error("sql not ready");
    await sql`DELETE FROM auth.login_lockout`;
    await recordLoginFailure(deps(), EMAIL);

    const cols = await sql<{ column_name: string }[]>`
      SELECT column_name::text AS column_name
      FROM information_schema.columns
      WHERE table_schema = 'auth' AND table_name = 'login_lockout'
      ORDER BY ordinal_position
    `;
    const names = cols.map((c) => c.column_name);
    expect(names).not.toContain("email");
    expect(names).toContain("subject_fingerprint");

    const fp = subjectFingerprint(hmacKey, EMAIL.trim().toLowerCase());
    expect(fp).not.toEqual(EMAIL);
    // Raw email must never appear as fingerprint value.
    const leak = await sql<{ n: string }[]>`
      SELECT count(*)::text AS n FROM auth.login_lockout
      WHERE subject_fingerprint = ${EMAIL}
    `;
    expect(leak[0]?.n).toBe("0");
    const stored = await sql<{ subject_fingerprint: string }[]>`
      SELECT subject_fingerprint FROM auth.login_lockout
      WHERE subject_fingerprint = ${fp}
    `;
    expect(stored).toHaveLength(1);
  });

  test("two connections + barrier: concurrent UPSERT → failure_count === 2", async () => {
    if (!sql) throw new Error("sql not ready");
    const url = process.env.AUTH_DATABASE_URL;
    if (!url) throw new Error("AUTH_DATABASE_URL missing");
    await sql`DELETE FROM auth.login_lockout`;

    const c1 = postgres(url, { max: 1 });
    const c2 = postgres(url, { max: 1 });
    const arrive = createBarrier(2);
    const kit = { ...defaultAuthKitConfig, maxLoginFailures: 10 };
    try {
      await Promise.all([
        (async () => {
          await arrive();
          await recordLoginFailure(
            { authDb: { client: c1 }, kit, subjectHmacKey: hmacKey },
            EMAIL,
          );
        })(),
        (async () => {
          await arrive();
          await recordLoginFailure(
            { authDb: { client: c2 }, kit, subjectHmacKey: hmacKey },
            EMAIL,
          );
        })(),
      ]);
    } finally {
      await Promise.all([c1.end({ timeout: 5 }), c2.end({ timeout: 5 })]);
    }

    const fp = subjectFingerprint(hmacKey, EMAIL.trim().toLowerCase());
    const rows = await sql<{ failure_count: number }[]>`
      SELECT failure_count FROM auth.login_lockout
      WHERE subject_fingerprint = ${fp}
    `;
    expect(rows[0]?.failure_count).toBe(2);
  });

  test("purgeStaleLoginLockouts removes expired unlocked rows", async () => {
    if (!sql) throw new Error("sql not ready");
    await sql`DELETE FROM auth.login_lockout`;
    const d = deps({ lockoutDurationSeconds: 60 });
    await recordLoginFailure(d, "stale-purge@test.local");
    await clearLoginFailures(d, EMAIL);
    await sql`
      UPDATE auth.login_lockout
      SET updated_at = now() - interval '2 hours', locked_until = NULL
    `;
    const n = await purgeStaleLoginLockouts(d);
    expect(n).toBeGreaterThanOrEqual(1);
    const left = await sql<{ n: string }[]>`
      SELECT count(*)::text AS n FROM auth.login_lockout
    `;
    expect(left[0]?.n).toBe("0");
  });
});
