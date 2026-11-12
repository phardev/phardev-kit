import { withTenant, type Sql } from "@repo/db";
import type { z } from "zod";
import { assertInputSize } from "./input-size.ts";
import { parseInput, parseOutput } from "./parse.ts";
import { assertPermitted } from "./permissions.ts";
import type { ReadyGate } from "./ready-gate.ts";
import type { ActionRegistry } from "./registry.ts";
import type { VerifiedSession } from "./session.ts";
import type {
  ActionContext,
  CoreLimits,
  PrivateAction,
} from "./types.ts";

type PrivateOpts<TInput extends z.ZodType, TOutput extends z.ZodType, TRole extends string> = {
  name: string;
  input: TInput;
  output: TOutput;
  permission: string;
  handler: (
    input: z.infer<TInput>,
    ctx: ActionContext<TRole>,
  ) => Promise<z.infer<TOutput>> | z.infer<TOutput>;
};

type PrivateDeps = {
  db: Sql;
  permissions: Record<string, readonly string[]>;
  publicActionNames: readonly string[];
  limits: Required<Pick<CoreLimits, "maxInputBytes">>;
  registry: ActionRegistry;
  ready: ReadyGate;
};

export function registerPrivateAction<
  TInput extends z.ZodType,
  TOutput extends z.ZodType,
  TRole extends string,
>(
  deps: PrivateDeps,
  opts: PrivateOpts<TInput, TOutput, TRole>,
): PrivateAction<z.infer<TOutput>, TRole> {
  if (deps.publicActionNames.includes(opts.name)) {
    throw new Error(
      `Private action "${opts.name}" must not appear in publicActions`,
    );
  }
  if (deps.registry.privateActions.has(opts.name)) {
    throw new Error(`Action "${opts.name}" is already registered`);
  }

  const action: PrivateAction<z.infer<TOutput>, TRole> = {
    name: opts.name,
    permission: opts.permission,
    kind: "private",
    async run(rawInput: unknown, session: VerifiedSession<TRole>) {
      deps.ready.ensureReady();
      assertInputSize(rawInput, deps.limits.maxInputBytes);
      assertPermitted(session.role, opts.permission, deps.permissions);
      const input = parseInput(opts.input, rawInput);
      return withTenant(deps.db, session.orgId, session.role, async (tx) => {
        const ctx: ActionContext<TRole> = {
          actor: {
            userId: session.userId,
            orgId: session.orgId,
            role: session.role,
          },
          tx,
        };
        const rawOut = await opts.handler(input, ctx);
        return parseOutput(opts.output, rawOut);
      });
    },
  };

  deps.registry.privateActions.set(opts.name, action);
  return action;
}
