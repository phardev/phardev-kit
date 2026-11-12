/**
 * Resolve @repo/db and @repo/core to template sources when running kit tests.
 */
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** @type {Record<string, string>} */
const aliases = {
  "@repo/db": join(root, "template/packages/db/src/index.ts"),
  "@repo/core": join(root, "template/packages/core/src/index.ts"),
  "@repo/core/project": join(
    root,
    "template/packages/core/src/project/index.ts",
  ),
  "@repo/auth": join(root, "template/packages/auth/src/index.ts"),
};

/**
 * @param {string} specifier
 * @param {object} context
 * @param {(specifier: string, context: object) => Promise<object>} nextResolve
 */
export async function resolve(specifier, context, nextResolve) {
  const target = aliases[specifier];
  if (target) {
    return nextResolve(pathToFileURL(target).href, context);
  }
  return nextResolve(specifier, context);
}
