import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
/** Kit repository root (parent of scripts/). */
export const repoRoot = resolve(__dirname, "..");
