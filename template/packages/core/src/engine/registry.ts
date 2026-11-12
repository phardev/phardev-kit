import type { AnyRegisteredAction } from "./types.ts";

export type ActionRegistry = {
  readonly privateActions: Map<string, AnyRegisteredAction>;
  readonly publicActions: Map<string, AnyRegisteredAction>;
};

export function createRegistry(): ActionRegistry {
  return {
    privateActions: new Map(),
    publicActions: new Map(),
  };
}

export function listRegistered(
  registry: ActionRegistry,
): AnyRegisteredAction[] {
  return [
    ...registry.privateActions.values(),
    ...registry.publicActions.values(),
  ];
}
