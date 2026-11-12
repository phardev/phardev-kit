import type { ActionRegistry } from "./registry.ts";

/**
 * Startup check: every publicActions entry ↔ one registered definePublicAction.
 * Private-in-whitelist is rejected at defineAction time.
 */
export function assertPublicWhitelistReady(
  registry: ActionRegistry,
  publicActionNames: readonly string[],
): void {
  const registered = registry.publicActions;
  const missing: string[] = [];
  for (const name of publicActionNames) {
    if (!registered.has(name)) {
      missing.push(name);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `publicActions whitelist entries without definePublicAction: ${missing.join(", ")}`,
    );
  }
  for (const name of registered.keys()) {
    if (!publicActionNames.includes(name)) {
      throw new Error(
        `Public action "${name}" is registered but missing from publicActions whitelist`,
      );
    }
  }
}
