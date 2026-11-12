/**
 * --import hook so kit tests can load template packages via @repo/*.
 *
 * Kit-repo only. Generated projects resolve @repo/* via pnpm workspace
 * (package.json name + workspace:*) — this hook is never installed there.
 * Step 5: generate-local must prove projects typecheck/lint without it.
 */
import { register } from "node:module";

register("./repo-aliases-hook.mjs", import.meta.url);
