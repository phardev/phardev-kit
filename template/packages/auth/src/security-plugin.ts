import { APIError, createAuthMiddleware } from "better-auth/api";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import { isLoginLocked } from "./login-lockout.ts";
import type { AuthEventSink, LeakedPasswordChecker } from "./ports.ts";
import { onSignInAfter, onTwoFactorAfter } from "./security-hooks.ts";

const INVALID_LOGIN = {
  message: "Invalid email or password",
  code: "INVALID_EMAIL_OR_PASSWORD",
} as const;
const SIGN_IN = "/sign-in/email";
const PWD_PATHS = new Set(["/sign-up/email", "/change-password", "/reset-password"]);
const TF_VERIFY = new Set(["/two-factor/verify-totp", "/two-factor/verify-backup-code"]);

export type SecurityDeps = {
  authDb: AuthDb;
  kit: AuthKitConfig;
  events: AuthEventSink;
  subjectHmacKey: string;
  leaked?: LeakedPasswordChecker | undefined;
};

function bodyEmail(ctx: { body?: unknown }): string | undefined {
  const b = ctx.body as { email?: string } | undefined;
  return typeof b?.email === "string" ? b.email : undefined;
}

function bodyPassword(ctx: { body?: unknown }): string | undefined {
  const b = ctx.body as { password?: string; newPassword?: string } | undefined;
  if (typeof b?.newPassword === "string") return b.newPassword;
  if (typeof b?.password === "string") return b.password;
  return undefined;
}

/** Kit lockout + leaked-password gate + AuthEventSink (no admin plugin). */
export function securityPlugin(deps: SecurityDeps) {
  const lockout = {
    authDb: deps.authDb,
    kit: deps.kit,
    subjectHmacKey: deps.subjectHmacKey,
  };
  return {
    id: "phardev-security",
    hooks: {
      before: [
        {
          matcher: (ctx: { path?: string }) => ctx.path === SIGN_IN,
          handler: createAuthMiddleware(async (ctx) => {
            const email = bodyEmail(ctx);
            if (email && (await isLoginLocked(lockout, email))) {
              await deps.events.emit({ type: "login_lockout", email });
              throw APIError.fromStatus("UNAUTHORIZED", INVALID_LOGIN);
            }
          }),
        },
        {
          matcher: (ctx: { path?: string }) =>
            !!ctx.path && PWD_PATHS.has(ctx.path),
          handler: createAuthMiddleware(async (ctx) => {
            const password = bodyPassword(ctx);
            if (
              password &&
              deps.leaked &&
              (await deps.leaked.isLeaked(password))
            ) {
              throw APIError.fromStatus(400, {
                message: "Password is compromised",
                code: "PASSWORD_COMPROMISED",
              });
            }
          }),
        },
        {
          matcher: (ctx: { path?: string }) =>
            !!ctx.path && TF_VERIFY.has(ctx.path),
          handler: createAuthMiddleware(async (ctx) => {
            if (deps.kit.allowTrustedDevice) return;
            const body = ctx.body as Record<string, unknown> | undefined;
            if (!body || body.trustDevice !== true) return;
            return {
              context: { body: { ...body, trustDevice: false } },
            };
          }),
        },
      ],
      after: [
        {
          matcher: (ctx: { path?: string }) => ctx.path === SIGN_IN,
          handler: createAuthMiddleware(async (ctx) => {
            await onSignInAfter({ ...lockout, events: deps.events }, ctx);
          }),
        },
        {
          matcher: (ctx: { path?: string }) =>
            !!ctx.path && TF_VERIFY.has(ctx.path),
          handler: createAuthMiddleware(async (ctx) => {
            await onTwoFactorAfter(deps, ctx);
          }),
        },
      ],
    },
  };
}
