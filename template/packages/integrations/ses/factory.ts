import { SESv2Client } from "@aws-sdk/client-sesv2";
import { createSesEmailSender, type SesEmailSender } from "./client.ts";

export type SesFromEnvOptions = {
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
};

/**
 * Build SES sender when SES_FROM_EMAIL is set; otherwise null.
 * Region: SES_REGION or AWS_REGION.
 */
export function createSesEmailSenderFromEnv(
  opts: SesFromEnvOptions = {},
): SesEmailSender | null {
  const source = opts.env ?? process.env;
  const from = source.SES_FROM_EMAIL?.trim();
  if (!from) return null;
  const region =
    source.SES_REGION?.trim() || source.AWS_REGION?.trim() || "";
  if (!region) {
    throw new Error("SES_FROM_EMAIL set but SES_REGION/AWS_REGION missing");
  }
  const client = new SESv2Client({ region });
  const senderOpts: Parameters<typeof createSesEmailSender>[0] = {
    client: { send: (command) => client.send(command) },
    from,
  };
  if (opts.timeoutMs !== undefined) senderOpts.timeoutMs = opts.timeoutMs;
  return createSesEmailSender(senderOpts);
}
