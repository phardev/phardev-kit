import type { VerifiedSession } from "./session.ts";

/**
 * Test-only mint for VerifiedSession. Not exported from @repo/core public API.
 * Lint: import banned outside *.test.* / tests/**.
 */
export function createTestSession<TRole extends string>(actor: {
  userId: string;
  orgId: string;
  role: TRole;
}): VerifiedSession<TRole> {
  return actor as VerifiedSession<TRole>;
}
