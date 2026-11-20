/** Closed error when resolveSessionRole fails (fail-closed — no VerifiedSession). */

export class SessionRoleUnresolvedError extends Error {
  readonly code = "SESSION_ROLE_UNRESOLVED";
  constructor(message = "SESSION_ROLE_UNRESOLVED") {
    super(message);
    this.name = "SessionRoleUnresolvedError";
  }
}
