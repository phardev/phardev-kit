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
  orgId: z.string().uuid(),
});

/** Demo private action for apps/web (Lot 9) — always goes through defineAction. */
export function defineDemoPing(core: ProjectCore) {
  return core.defineAction({
    name: "project.demoPing",
    permission: "project.demoPing",
    input: inputSchema,
    output: outputSchema,
    handler: async (_input, ctx) => ({
      ok: true as const,
      orgId: ctx.actor.orgId,
    }),
  });
}

export type DemoPingAction = ReturnType<typeof defineDemoPing>;
