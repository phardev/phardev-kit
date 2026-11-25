import type { KeyProvider } from "@repo/db";
import { organization, twoFactor } from "better-auth/plugins";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import { backupCodeStore } from "./field-crypto.ts";
import type {
  AuthEventSink,
  EmailSender,
  LeakedPasswordChecker,
} from "./ports.ts";
import { securityPlugin } from "./security-plugin.ts";

type PluginDeps = {
  kit: AuthKitConfig;
  authDb: AuthDb;
  keyProvider: KeyProvider;
  email?: EmailSender | undefined;
  events: AuthEventSink;
  subjectHmacKey: string;
  leaked?: LeakedPasswordChecker | undefined;
};

/**
 * Better Auth plugins.
 * TOTP: BA secret (écart). Backup codes: KeyProvider envelope.
 */
export function authPlugins(deps: PluginDeps) {
  const { kit, authDb, keyProvider, email, events, leaked, subjectHmacKey } =
    deps;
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
      issuer: kit.totpIssuer,
      backupCodeOptions: {
        storeBackupCodes: backupCodeStore(keyProvider),
      },
      accountLockout: {
        enabled: true,
        maxFailedAttempts: kit.twoFactorMaxFailedAttempts,
        durationSeconds: kit.lockoutDurationSeconds,
      },
    }),
    securityPlugin({ authDb, kit, events, leaked, subjectHmacKey }),
  ];
}
