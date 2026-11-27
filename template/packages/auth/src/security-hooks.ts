import { isAPIError } from "better-auth/api";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import {
  clearLoginFailures,
  recordLoginFailure,
  type LoginLockoutDeps,
} from "./login-lockout.ts";
import type { AuthEventSink } from "./ports.ts";
import {
  revokeUnverifiedSessions,
  stampTwoFactorVerified,
} from "./session-2fa.ts";

type HookCtx = {
  body?: unknown;
  path?: string;
  context: {
    newSession?: {
      user: { id: string; twoFactorEnabled?: boolean };
      session: { id: string };
    } | null;
    returned?: unknown;
  };
};

type Deps = LoginLockoutDeps & {
  events: AuthEventSink;
};

function bodyEmail(ctx: { body?: unknown }): string | undefined {
  const b = ctx.body as { email?: string } | undefined;
  return typeof b?.email === "string" ? b.email : undefined;
}

function isTwoFactorPending(returned: unknown): boolean {
  return (
    !!returned &&
    typeof returned === "object" &&
    "twoFactorRedirect" in returned &&
    (returned as { twoFactorRedirect?: boolean }).twoFactorRedirect === true
  );
}

export async function onSignInAfter(deps: Deps, ctx: HookCtx) {
  const email = bodyEmail(ctx);
  if (!email) return;
  if (ctx.context.newSession) {
    await clearLoginFailures(deps, email);
    await deps.events.emit({
      type: "login_success",
      userId: ctx.context.newSession.user.id,
    });
    return;
  }
  if (isTwoFactorPending(ctx.context.returned)) {
    await clearLoginFailures(deps, email);
    return;
  }
  if (!isAPIError(ctx.context.returned)) return;
  const locked = await recordLoginFailure(deps, email);
  await deps.events.emit({ type: "login_failure", email });
  if (locked) await deps.events.emit({ type: "login_lockout", email });
}

export async function onTwoFactorAfter(
  deps: { authDb: AuthDb; kit: AuthKitConfig; events: AuthEventSink },
  ctx: HookCtx,
) {
  const bundle = ctx.context.newSession;
  if (!bundle?.session) return;
  await stampTwoFactorVerified(deps.authDb, bundle.session.id);
  await revokeUnverifiedSessions(
    deps.authDb,
    bundle.user.id,
    bundle.session.id,
  );
  await deps.events.emit({
    type: "two_factor_success",
    userId: bundle.user.id,
  });
  await deps.events.emit({
    type: "login_success",
    userId: bundle.user.id,
  });
}
