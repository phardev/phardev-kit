import { z } from "zod";

/** Example response schema — replace per service. */
export const probeResponseSchema = z
  .object({
    ok: z.boolean(),
    id: z.string().min(1),
  })
  .strict();

export type ProbeResponse = z.infer<typeof probeResponseSchema>;
