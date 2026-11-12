import {
  assertMatrixExpectations,
  assertMatrixMatches,
  type MatrixExpectation,
} from "./matrix-expect.ts";
import { assertActionFilesRegistered } from "./matrix-load.ts";
import type { ReadyGate } from "./ready-gate.ts";
import { listRegistered, type ActionRegistry } from "./registry.ts";
import { assertPublicWhitelistReady } from "./whitelist.ts";

export type { MatrixExpectation, MatrixVerdict } from "./matrix-expect.ts";

export type RunMatrixOptions = {
  /** Absolute path to project/actions (globbed recursively). */
  actionsDir: string;
  expected: MatrixExpectation;
};

export type MatrixDeps = {
  registry: ActionRegistry;
  roles: readonly string[];
  permissions: Record<string, readonly string[]>;
  publicActionNames: readonly string[];
  ready: ReadyGate;
};

export function assertReady(deps: Pick<MatrixDeps, "registry" | "publicActionNames">): void {
  assertPublicWhitelistReady(deps.registry, deps.publicActionNames);
}

export async function runMatrix(
  deps: MatrixDeps,
  options: RunMatrixOptions,
): Promise<void> {
  deps.ready.ensureReady();
  await assertActionFilesRegistered(options.actionsDir, deps.registry);
  const actions = listRegistered(deps.registry);
  assertMatrixExpectations(actions, deps.roles, options.expected);
  assertMatrixMatches(actions, deps.roles, options.expected, deps.permissions);
}
