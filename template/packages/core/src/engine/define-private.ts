import type { AuditWriter, KeyProvider, Sql } from "@repo/db";
import type { z } from "zod";
import { raceWithTimeout } from "./race-with-timeout.ts";
import type { ReadyGate } from "./ready-gate.ts";
import type { ActionRegistry } from "./registry.ts";
import { runPrivateAction } from "./run-private.ts";
import type {
  ActionContext,
  CoreLimits,
  PrivateAction,
} from "./types.ts";

type PrivateOpts<
  TInput extends z.ZodType,
  TOutput extends z.ZodType,
  TRole extends string,
> = {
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
  limits: Required<Pick<CoreLimits, "maxInputBytes" | "actionTimeoutMs">>;
  registry: ActionRegistry;
  ready: ReadyGate;
  audit: AuditWriter;
  keyProvider: KeyProvider;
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
    run: (rawInput, session) =>
      raceWithTimeout(
        runPrivateAction(deps, opts, rawInput, session),
        deps.limits.actionTimeoutMs,
      ),
  };

  deps.registry.privateActions.set(opts.name, action);
  return action;
}
