import { z } from "zod";

/** Defaults aligned with KIT-0016 / kit.config budgets. */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function paginationSchema(opts?: {
  defaultLimit?: number;
  maxLimit?: number;
}) {
  const maxLimit = opts?.maxLimit ?? MAX_PAGE_SIZE;
  const defaultLimit = opts?.defaultLimit ?? DEFAULT_PAGE_SIZE;
  return z.object({
    limit: z.number().int().min(1).max(maxLimit).default(defaultLimit),
    cursor: z.string().min(1).optional(),
  });
}
