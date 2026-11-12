import { isAPIError } from "better-auth/api";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import {
  clearLoginFailures,
  recordLoginFailure,
} from "./login-lockout.ts";
import type { AuthEventSink } from "./ports.ts";

type HookCtx = {
  body?: unknown;
  context: {
    newSession?: { user: { id: string } } | null;
    returned?: unknown;
  };
};

type Deps = {
  authDb: AuthDb;
  kit: AuthKitConfig;
  events?: AuthEventSink | undefined;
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
    await clearLoginFailures(deps.authDb, email);
    await deps.events?.emit({
      type: "login_success",
      userId: ctx.context.newSession.user.id,
    });
    return;
  }
  if (isTwoFactorPending(ctx.context.returned)) {
    await clearLoginFailures(deps.authDb, email);
    return;
  }
  if (!isAPIError(ctx.context.returned)) return;
  const locked = await recordLoginFailure(deps.authDb, email, deps.kit);
  await deps.events?.emit({ type: "login_failure", email });
  if (locked) await deps.events?.emit({ type: "login_lockout", email });
}

export async function onTwoFactorAfter(deps: Deps, ctx: HookCtx) {
  const session = ctx.context.newSession;
  if (!session) return;
  await deps.events?.emit({
    type: "two_factor_success",
    userId: session.user.id,
  });
  await deps.events?.emit({
    type: "login_success",
    userId: session.user.id,
  });
}
