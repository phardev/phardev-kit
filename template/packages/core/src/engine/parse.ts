import type { z } from "zod";
import { ValidationError } from "./errors.ts";

export function parseInput<T extends z.ZodType>(
  schema: T,
  raw: unknown,
): z.infer<T> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new ValidationError("Invalid input");
  }
  return result.data;
}

/** Parse/strip handler output — only declared fields pass (F-41). */
export function parseOutput<T extends z.ZodType>(
  schema: T,
  value: unknown,
): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ValidationError("Invalid output");
  }
  return result.data;
}
