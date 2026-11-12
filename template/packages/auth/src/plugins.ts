import { organization, twoFactor } from "better-auth/plugins";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import type { AuthEnv } from "./env.ts";
import { backupCodeStore } from "./field-crypto.ts";
import type {
  AuthEventSink,
  EmailSender,
  LeakedPasswordChecker,
} from "./ports.ts";
import { securityPlugin } from "./security-plugin.ts";

type PluginDeps = {
  env: AuthEnv;
  kit: AuthKitConfig;
  authDb: AuthDb;
  email?: EmailSender | undefined;
  events?: AuthEventSink | undefined;
  leaked?: LeakedPasswordChecker | undefined;
};

/**
 * Better Auth plugins for Lot 4c.
 * TOTP: BA secret. Backup codes: AUTH_FIELD_ENCRYPTION_KEY.
 */
export function authPlugins(deps: PluginDeps) {
  const { env, kit, authDb, email, events, leaked } = deps;
  return [
    organization({
      teams: { enabled: false },
      invitationExpiresIn: kit.invitationExpiresSeconds,
      requireEmailVerificationOnInvitation: true,
      sendInvitationEmail: async (data) => {
        await email?.send({
          to: data.email,
          subject: "Organization invitation",
          text: data.id,
        });
      },
    }),
    twoFactor({
      issuer: "phardev",
      backupCodeOptions: {
        storeBackupCodes: backupCodeStore(env.AUTH_FIELD_ENCRYPTION_KEY),
      },
      accountLockout: {
        enabled: true,
        maxFailedAttempts: kit.twoFactorMaxFailedAttempts,
        durationSeconds: kit.lockoutDurationSeconds,
      },
    }),
    securityPlugin({ authDb, kit, events, leaked }),
  ];
}
