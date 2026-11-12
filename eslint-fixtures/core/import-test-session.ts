/**
 * Fixture: non-test module must not import test-session (F-02).
 */
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";

export const session = createTestSession({
  userId: "u1",
  orgId: "00000000-0000-7000-8000-0000000000a1",
  role: "member",
});
