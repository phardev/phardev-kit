import type { z } from "zod";
import { assertInputSize } from "./input-size.ts";
import { parseInput, parseOutput } from "./parse.ts";
import { raceWithTimeout } from "./race-with-timeout.ts";
import type { ReadyGate } from "./ready-gate.ts";
import type { ActionRegistry } from "./registry.ts";
import type { CoreLimits, PublicAction } from "./types.ts";

type PublicOpts<
  TInput extends z.ZodType,
  TOutput extends z.ZodType,
> = {
  name: string;
  input: TInput;
  output: TOutput;
  handler: (
    input: z.infer<TInput>,
  ) => Promise<z.infer<TOutput>> | z.infer<TOutput>;
};

type PublicDeps = {
  publicActionNames: readonly string[];
  limits: Required<Pick<CoreLimits, "maxInputBytes" | "actionTimeoutMs">>;
  registry: ActionRegistry;
  ready: ReadyGate;
};

export function registerPublicAction<
  TInput extends z.ZodType,
  TOutput extends z.ZodType,
>(
  deps: PublicDeps,
  opts: PublicOpts<TInput, TOutput>,
): PublicAction<z.infer<TOutput>> {
  if (!deps.publicActionNames.includes(opts.name)) {
    throw new Error(
      `Public action "${opts.name}" is missing from publicActions whitelist`,
    );
  }
  if (deps.registry.publicActions.has(opts.name)) {
    throw new Error(`Action "${opts.name}" is already registered`);
  }

  const action: PublicAction<z.infer<TOutput>> = {
    name: opts.name,
    kind: "public",
    async run(rawInput: unknown) {
      return raceWithTimeout(
        (async () => {
          deps.ready.ensureReady();
          assertInputSize(rawInput, deps.limits.maxInputBytes);
          const input = parseInput(opts.input, rawInput);
          const rawOut = await opts.handler(input);
          return parseOutput(opts.output, rawOut);
        })(),
        deps.limits.actionTimeoutMs,
      );
    },
  };

  deps.registry.publicActions.set(opts.name, action);
  return action;
}
