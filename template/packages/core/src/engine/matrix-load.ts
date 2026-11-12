import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import type { ActionRegistry } from "./registry.ts";
import type { AnyRegisteredAction } from "./types.ts";

const ACTION_FILE = /\.(mts|mjs|cts|js|ts)$/;

function isAction(value: unknown): value is AnyRegisteredAction {
  if (value == null || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.name === "string" &&
    (v.kind === "private" || v.kind === "public") &&
    typeof v.run === "function"
  );
}

async function listActionFiles(actionsDir: string): Promise<string[]> {
  /** @type {string[]} */
  const out: string[] = [];
  async function walk(dir: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (code === "ENOENT") {
        throw new Error(`actionsDir not found: ${actionsDir}`);
      }
      throw err;
    }
    for (const entry of entries) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(abs);
        continue;
      }
      if (entry.isFile() && ACTION_FILE.test(entry.name)) {
        out.push(abs);
      }
    }
  }
  await walk(actionsDir);
  return out.sort();
}

function registryHas(registry: ActionRegistry, name: string): boolean {
  return registry.privateActions.has(name) || registry.publicActions.has(name);
}

/**
 * Import every file under actionsDir; each exported action must be registered.
 */
export async function assertActionFilesRegistered(
  actionsDir: string,
  registry: ActionRegistry,
): Promise<void> {
  const files = await listActionFiles(actionsDir);
  for (const abs of files) {
    const mod = await import(pathToFileURL(abs).href);
    for (const [exportName, value] of Object.entries(mod)) {
      if (!isAction(value)) continue;
      if (!registryHas(registry, value.name)) {
        const rel = relative(actionsDir, abs);
        throw new Error(
          `Action file "${rel}" exports "${exportName}" (action "${value.name}") which is not registered via defineAction/definePublicAction`,
        );
      }
    }
  }
}
