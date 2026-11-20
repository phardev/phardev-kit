import type { AuthEventSink } from "./ports.ts";

/**
 * Journalise le refus SESSION_ROLE_UNRESOLVED (code + userId + orgId)
 * et l'émet vers AuthEventSink → audit_log (denied). Pas de donnée sensible.
 */
export async function logSessionRoleUnresolved(
  events: AuthEventSink,
  userId: string,
  orgId: string,
): Promise<void> {
  console.warn(
    JSON.stringify({
      code: "SESSION_ROLE_UNRESOLVED",
      userId,
      orgId,
    }),
  );
  await events.emit({
    type: "session_role_unresolved",
    userId,
    orgId,
    code: "SESSION_ROLE_UNRESOLVED",
  });
}
