import { AsyncLocalStorage } from "node:async_hooks";
import { tryGetCurrentAuthEndpointContext } from "@better-auth/core/context";

const store = new AsyncLocalStorage<string>();

/** Explicit bind for tests / helpers (encryptBackupCodes path). */
export function enterBackupUserId(userId: string): void {
  if (!userId) throw new Error("backup user id is required");
  store.enterWith(userId);
}

export function runWithBackupUserId<T>(userId: string, fn: () => T): T {
  return store.run(userId, fn);
}

type EndpointLike = {
  context: {
    session?: { user?: { id?: string } } | null;
    secret: string;
    createAuthCookie: (name: string) => { name: string };
    internalAdapter: {
      findVerificationValue: (
        value: string,
      ) => Promise<{ value: string } | null>;
    };
  };
  getSignedCookie: (name: string, secret: string) => Promise<string | null>;
};

/**
 * Resolve user id for backup-code AAD: ALS override, else session, else pending 2FA cookie.
 * Called from store encrypt/decrypt inside BA's runWithEndpointContext.
 */
export async function requireBackupUserId(): Promise<string> {
  const fromAls = store.getStore();
  if (fromAls) return fromAls;

  const ctx = tryGetCurrentAuthEndpointContext() as EndpointLike | undefined;
  if (!ctx?.context) {
    throw new Error(
      "backup codes crypto requires user id context (endpoint or enterBackupUserId)",
    );
  }

  const sessionId = ctx.context.session?.user?.id;
  if (typeof sessionId === "string" && sessionId.length > 0) return sessionId;

  const cookie = ctx.context.createAuthCookie("two_factor");
  const token = await ctx.getSignedCookie(cookie.name, ctx.context.secret);
  if (!token) {
    throw new Error(
      "backup codes crypto requires user id context (no session or two_factor cookie)",
    );
  }
  const verification =
    await ctx.context.internalAdapter.findVerificationValue(token);
  if (!verification?.value) {
    throw new Error(
      "backup codes crypto requires user id context (invalid two_factor cookie)",
    );
  }
  return verification.value;
}
