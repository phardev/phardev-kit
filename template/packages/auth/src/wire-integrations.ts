import { createHibpLeakedPasswordChecker } from "@repo/integrations/hibp";
import { createSesEmailSenderFromEnv } from "@repo/integrations/ses";
import type { EmailSender, LeakedPasswordChecker } from "./ports.ts";

export type WireIntegrationsInput = {
  env: NodeJS.ProcessEnv;
  email?: EmailSender;
  leakedPasswords?: LeakedPasswordChecker;
  timeoutMs?: number;
};

export type WiredIntegrations = {
  email?: EmailSender;
  leakedPasswords?: LeakedPasswordChecker;
};

/**
 * Default Lot 6 wiring: SES when SES_FROM_EMAIL is set; HIBP unless HIBP_ENABLED=0.
 */
export function wireAuthIntegrations(
  input: WireIntegrationsInput,
): WiredIntegrations {
  const timeoutMs = input.timeoutMs ?? 5_000;
  const out: WiredIntegrations = {};

  if (input.email !== undefined) {
    out.email = input.email;
  } else {
    const ses = createSesEmailSenderFromEnv({ env: input.env, timeoutMs });
    if (ses) out.email = ses;
  }

  if (input.leakedPasswords !== undefined) {
    out.leakedPasswords = input.leakedPasswords;
  } else if (input.env.HIBP_ENABLED !== "0") {
    out.leakedPasswords = createHibpLeakedPasswordChecker({
      timeoutMs,
      onTimeout: ({ timeoutMs: ms }) => {
        console.warn(
          JSON.stringify({
            alert: "hibp_timeout_allow",
            timeoutMs: ms,
            message:
              "HIBP range request timed out — password accepted (fail-open)",
          }),
        );
      },
    });
  }

  return out;
}
