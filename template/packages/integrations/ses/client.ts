import { withTimeout } from "../src/timeout.ts";
import {
  sesSendInputSchema,
  sesSendResultSchema,
  type SesSendInput,
} from "./schemas.ts";

/** Minimal SESv2 surface — injectable for fakes / contract tests. */
export type Sesv2Like = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  send: (command: any) => Promise<unknown>;
};

export type SesEmailSenderOptions = {
  client: Sesv2Like;
  from: string;
  timeoutMs?: number;
  /** Injected command factory (tests avoid loading AWS SDK). */
  createSendEmailCommand?: (input: {
    FromEmailAddress: string;
    Destination: { ToAddresses: string[] };
    Content: {
      Simple: {
        Subject: { Data: string };
        Body: { Text: { Data: string } };
      };
    };
  }) => unknown;
};

export type SesEmailSender = {
  send: (input: SesSendInput) => Promise<void>;
};

/** AWS SES v2 EmailSender port (structural match for auth EmailSender). */
export function createSesEmailSender(
  opts: SesEmailSenderOptions,
): SesEmailSender {
  const timeoutMs = opts.timeoutMs ?? 5_000;
  const from = opts.from.trim();
  if (!from) throw new Error("createSesEmailSender: from is required");

  return {
    async send(raw) {
      const input = sesSendInputSchema.parse(raw);
      const commandInput = {
        FromEmailAddress: from,
        Destination: { ToAddresses: [input.to] },
        Content: {
          Simple: {
            Subject: { Data: input.subject },
            Body: { Text: { Data: input.text } },
          },
        },
      };
      const command = opts.createSendEmailCommand
        ? opts.createSendEmailCommand(commandInput)
        : await defaultSendEmailCommand(commandInput);
      const result = await withTimeout(
        () => opts.client.send(command),
        { ms: timeoutMs },
      );
      sesSendResultSchema.parse(result ?? {});
    },
  };
}

async function defaultSendEmailCommand(input: unknown): Promise<unknown> {
  const { SendEmailCommand } = await import("@aws-sdk/client-sesv2");
  return new SendEmailCommand(input as never);
}
