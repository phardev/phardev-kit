import { z } from "zod";

export const sesSendInputSchema = z
  .object({
    to: z.string().email(),
    subject: z.string().min(1).max(998),
    text: z.string().min(1).max(256_000),
  })
  .strict();

export type SesSendInput = z.infer<typeof sesSendInputSchema>;

export const sesSendResultSchema = z
  .object({
    MessageId: z.string().min(1).optional(),
  })
  .passthrough();
