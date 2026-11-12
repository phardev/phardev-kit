import type { VerifiedSession } from "@repo/core";

/**
 * Only packages/auth may mint VerifiedSession in production.
 * Same brand cast as createTestSession (packages/core test helper).
 */
export function mintVerifiedSession<TRole extends string>(actor: {
  userId: string;
  orgId: string;
  role: TRole;
}): VerifiedSession<TRole> {
  return actor as VerifiedSession<TRole>;
}
