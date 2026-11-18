import { z } from "zod";

/** One line of HIBP range API: SUFFIX:COUNT */
export const hibpRangeLineSchema = z
  .string()
  .regex(/^[0-9A-F]{35}:\d+$/i);

export type HibpRangeLine = z.infer<typeof hibpRangeLineSchema>;
