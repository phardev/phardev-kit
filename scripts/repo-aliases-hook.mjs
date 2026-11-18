/**
 * Resolve @repo/* packages to template sources when running kit tests.
 */
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = (rel) => join(root, "template/packages", rel);

/** @type {Record<string, string>} */
const aliases = {
  "@repo/db": pkg("db/src/index.ts"),
  "@repo/core": pkg("core/src/index.ts"),
  "@repo/core/project": pkg("core/src/project/index.ts"),
  "@repo/auth": pkg("auth/src/index.ts"),
  "@repo/ui": pkg("ui/src/index.ts"),
  "@repo/integrations": pkg("integrations/src/index.ts"),
  "@repo/integrations/worker": pkg("integrations/src/worker/index.ts"),
  "@repo/integrations/ingest": pkg("integrations/src/ingest/create-ingest.ts"),
  "@repo/integrations/hibp": pkg("integrations/hibp/index.ts"),
  "@repo/integrations/ses": pkg("integrations/ses/index.ts"),
  "@repo/integrations/_template": pkg("integrations/_template/index.ts"),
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
