/**
 * Compile-time F-02: plain actor object is not a VerifiedSession.
 * If the brand is broken, @ts-expect-error becomes unused and tsc fails.
 */
import type { VerifiedSession } from "../../../template/packages/core/src/index.ts";

type NeedsSession = (session: VerifiedSession<"member">) => void;

declare const runWithSession: NeedsSession;
declare const plain: {
  userId: string;
  orgId: string;
  role: "member";
};

// @ts-expect-error — unbranded session must not be assignable to VerifiedSession
runWithSession(plain);
