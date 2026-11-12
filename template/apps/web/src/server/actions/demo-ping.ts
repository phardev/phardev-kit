"use server";

import { loadVerifiedSession } from "../auth.ts";
import { getProjectCore } from "../core.ts";
import { runPrivateAction } from "../run-private.ts";
import {
  isUnauthorizedError,
  UnauthorizedError,
} from "../unauthorized.ts";

export type DemoPingResult =
  | { ok: true; orgId: string }
  | { ok: false; error: "unauthorized" };

/**
 * Server action — calls requireSession itself (layout is not a gate).
 */
export async function demoPingAction(): Promise<DemoPingResult> {
  try {
    const { demoPing } = getProjectCore();
    const out = await runPrivateAction(demoPing, {}, loadVerifiedSession);
    return out;
  } catch (err) {
    if (isUnauthorizedError(err) || err instanceof UnauthorizedError) {
      return { ok: false, error: "unauthorized" };
    }
    throw err;
  }
}
