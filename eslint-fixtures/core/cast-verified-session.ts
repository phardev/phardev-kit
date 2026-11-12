/**
 * Fixture: casting to VerifiedSession must fail ESLint (F-02).
 */
import type { VerifiedSession } from "../../template/packages/core/src/engine/session.ts";

const plain = {
  userId: "u1",
  orgId: "00000000-0000-7000-8000-0000000000a1",
  role: "member",
};

export const forged = plain as VerifiedSession;
