import { v7 as uuidv7 } from "uuid";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthEnv } from "./env.ts";
import type { AuthEventSink, EmailSender } from "./ports.ts";
import { authRateLimitOptions } from "./rate-limit-options.ts";

export function emailPasswordOpts(
  kit: AuthKitConfig,
  email: EmailSender | undefined,
  events: AuthEventSink,
) {
  return {
    enabled: true as const,
    disableSignUp: !kit.allowPublicSignUp,
    minPasswordLength: 12,
    requireEmailVerification: true,
    autoSignIn: false,
    resetPasswordTokenExpiresIn: kit.verificationExpiresSeconds,
    sendResetPassword: async ({
      user,
      url,
    }: {
      user: { email: string };
      url: string;
    }) => {
      await email?.send({ to: user.email, subject: "Reset password", text: url });
      await events.emit({
        type: "password_reset_requested",
        email: user.email,
      });
    },
  };
}

export function emailVerificationOpts(
  kit: AuthKitConfig,
  email: EmailSender | undefined,
) {
  return {
    sendOnSignUp: true,
    expiresIn: kit.verificationExpiresSeconds,
    sendVerificationEmail: async ({
      user,
      url,
    }: {
      user: { email: string };
      url: string;
    }) => {
      await email?.send({ to: user.email, subject: "Verify email", text: url });
    },
  };
}

export function coreAuthOptions(
  env: AuthEnv,
  kit: AuthKitConfig,
  email: EmailSender | undefined,
  events: AuthEventSink,
  /** Optional raw env for non-secret flags (e2e cookie mode). */
  source: NodeJS.ProcessEnv = process.env,
) {
  const secureCookies = source.AUTH_COOKIE_SECURE !== "0";
  return {
    appName: "phardev",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: env.trustedOrigins,
    emailAndPassword: emailPasswordOpts(kit, email, events),
    emailVerification: emailVerificationOpts(kit, email),
    rateLimit: authRateLimitOptions(),
    session: {
      expiresIn: kit.sessionMaxAgeSeconds,
      updateAge: kit.sessionIdleTimeoutSeconds,
      cookieCache: { enabled: false },
      additionalFields: {
        twoFactorVerifiedAt: {
          type: "date" as const,
          required: false,
          input: false,
        },
      },
    },
    verification: { storeIdentifier: "hashed" as const },
    telemetry: { enabled: false as const },
    advanced: {
      // AUTH_COOKIE_SECURE=0 → localhost e2e only (Playwright HTTP). Default secure.
      useSecureCookies: secureCookies,
      database: { generateId: () => uuidv7() },
      defaultCookieAttributes: {
        httpOnly: true,
        secure: secureCookies,
        sameSite: "lax" as const,
        path: "/",
      },
    },
  };
}
