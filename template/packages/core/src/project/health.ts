import { z } from "zod";
import type { CoreApi } from "../engine/core-api.ts";
import {
  PROJECT_PERMISSIONS,
  PROJECT_PUBLIC_ACTIONS,
  PROJECT_ROLES,
} from "./permissions.ts";

type ProjectCore = CoreApi<
  typeof PROJECT_ROLES,
  typeof PROJECT_PERMISSIONS,
  typeof PROJECT_PUBLIC_ACTIONS
>;

const inputSchema = z.object({}).strict();
const outputSchema = z.object({
  ok: z.literal(true),
});

/** Public health probe — whitelist only (ADR-0007). */
export function defineHealth(core: ProjectCore) {
  return core.definePublicAction({
    name: "system.health",
    input: inputSchema,
    output: outputSchema,
    handler: () => ({ ok: true as const }),
  });
}

export type HealthAction = ReturnType<typeof defineHealth>;
