import type { AuditResult, AuditWriter } from "@repo/db";
import type { AuthEvent, AuthEventSink } from "./ports.ts";
import { subjectFingerprint } from "./subject-fingerprint.ts";

export type AuditAuthEventSinkOptions = {
  audit: AuditWriter;
  /** 32-byte key as base64 — no default (KIT-0012). */
  subjectHmacKey: string;
};

const DENIED_TYPES = new Set<AuthEvent["type"]>([
  "login_failure",
  "login_lockout",
  "two_factor_failure",
  "password_reset_refused",
  "session_role_unresolved",
]);

export function authEventResult(type: AuthEvent["type"]): AuditResult {
  return DENIED_TYPES.has(type) ? "denied" : "allowed";
}

/**
 * Persists auth events to audit.audit_log.
 * Never writes email — userId when present, else HMAC fingerprint.
 * Failures → result "denied".
 */
export function createAuditAuthEventSink(
  opts: AuditAuthEventSinkOptions,
): AuthEventSink {
  const { audit, subjectHmacKey } = opts;
  subjectFingerprint(subjectHmacKey, "probe");

  return {
    async emit(event: AuthEvent) {
      const actorUserId =
        "userId" in event && typeof event.userId === "string"
          ? event.userId
          : null;
      const actorOrgId =
        "orgId" in event && typeof event.orgId === "string"
          ? event.orgId
          : null;
      const fingerprint =
        "email" in event && typeof event.email === "string"
          ? subjectFingerprint(subjectHmacKey, event.email)
          : undefined;
      const errorCode =
        "code" in event && typeof event.code === "string"
          ? event.code
          : undefined;

      await audit.write({
        action: `auth.${event.type}`,
        result: authEventResult(event.type),
        actorUserId,
        actorOrgId,
        meta: {
          eventType: event.type,
          ...(fingerprint ? { subjectFingerprint: fingerprint } : {}),
          ...(errorCode ? { errorCode } : {}),
        },
      });
    },
  };
}
