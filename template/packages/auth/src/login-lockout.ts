/**
 * Login lockout — auth.login_lockout keyed by subject fingerprint (HMAC).
 * Threshold / duration from AuthKitConfig (no secret defaults — KIT-0012).
 * Atomic UPSERT for concurrent failures (#97 / kit-proposal 023).
 */
import { v7 as uuidv7 } from "uuid";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import { subjectFingerprint } from "./subject-fingerprint.ts";

export type LoginLockoutDeps = {
  authDb: AuthDb;
  kit: AuthKitConfig;
  /** BETTER_AUTH_SECRET (32-byte base64/base64url) — HMAC key for fingerprint. */
  subjectHmacKey: string;
};

function normEmail(email: string): string {
  return email.trim().toLowerCase();
}

function fingerprintForEmail(email: string, hmacKey: string): string {
  return subjectFingerprint(hmacKey, normEmail(email));
}

type LockRow = {
  failure_count: number;
  locked_until: Date | null;
};

function rowLocked(row: LockRow | undefined): boolean {
  if (!row?.locked_until) return false;
  return new Date(row.locked_until).getTime() > Date.now();
}

/** True when subject is inside an active lockout window. */
export async function isLoginLocked(
  deps: LoginLockoutDeps,
  email: string,
): Promise<boolean> {
  const fingerprint = fingerprintForEmail(email, deps.subjectHmacKey);
  const rows = await deps.authDb.client<LockRow[]>`
    SELECT failure_count, locked_until
    FROM auth.login_lockout
    WHERE subject_fingerprint = ${fingerprint}
    LIMIT 1
  `;
  return rowLocked(rows[0]);
}

/**
 * Atomic increment of failure_count for fingerprint.
 * Concurrent callers cannot undercount (#97).
 * @returns whether the subject is locked after this call
 */
export async function recordLoginFailure(
  deps: LoginLockoutDeps,
  email: string,
): Promise<boolean> {
  const fingerprint = fingerprintForEmail(email, deps.subjectHmacKey);
  const thr = deps.kit.maxLoginFailures;
  const lockSec = deps.kit.lockoutDurationSeconds;
  const id = uuidv7();

  const rows = await deps.authDb.client<LockRow[]>`
    INSERT INTO auth.login_lockout AS ll (
      id, subject_fingerprint, failure_count, locked_until, updated_at
    )
    VALUES (
      ${id}::uuid,
      ${fingerprint},
      1,
      CASE
        WHEN 1 >= ${thr}
          THEN now() + make_interval(secs => ${lockSec})
        ELSE NULL
      END,
      now()
    )
    ON CONFLICT (subject_fingerprint) DO UPDATE SET
      failure_count = ll.failure_count + 1,
      locked_until = CASE
        WHEN ll.failure_count + 1 >= ${thr}
          THEN now() + make_interval(secs => ${lockSec})
        ELSE NULL
      END,
      updated_at = now()
    RETURNING failure_count, locked_until
  `;
  return rowLocked(rows[0]);
}

/** Clear counter after successful password authentication. */
export async function clearLoginFailures(
  deps: LoginLockoutDeps,
  email: string,
): Promise<void> {
  const fingerprint = fingerprintForEmail(email, deps.subjectHmacKey);
  await deps.authDb.client`
    DELETE FROM auth.login_lockout
    WHERE subject_fingerprint = ${fingerprint}
  `;
}

/**
 * Purge stale lockout rows (retention = lockoutDurationSeconds).
 * Keeps actively locked rows. Call from worker / cron — not every request.
 */
export async function purgeStaleLoginLockouts(
  deps: Pick<LoginLockoutDeps, "authDb" | "kit">,
): Promise<number> {
  const retentionSec = deps.kit.lockoutDurationSeconds;
  const rows = await deps.authDb.client<{ id: string }[]>`
    DELETE FROM auth.login_lockout
    WHERE updated_at < now() - make_interval(secs => ${retentionSec})
      AND (locked_until IS NULL OR locked_until < now())
    RETURNING id
  `;
  return rows.length;
}
