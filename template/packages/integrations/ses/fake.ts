import {
  sesSendInputSchema,
  type SesSendInput,
} from "./schemas.ts";
import type { SesEmailSender } from "./client.ts";

export type FakeSesEmailSender = SesEmailSender & {
  sent: SesSendInput[];
};

/** Records sends — no AWS calls. */
export function createFakeSesEmailSender(): FakeSesEmailSender {
  /** @type {SesSendInput[]} */
  const sent: SesSendInput[] = [];
  return {
    sent,
    async send(raw) {
      sent.push(sesSendInputSchema.parse(raw));
    },
  };
}
