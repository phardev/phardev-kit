#!/usr/bin/env node
/**
 * Regenerates src/project/generated-tokens.css from kitConfig.ui.activeTheme
 * (KIT-0020 / #76 / #88). Zone projet — hors kit.lock.
 * Resolution: project/<id>-theme.ts → project/themes/<id>.ts → tokens/themes/<id>.ts
 * Usage: pnpm --filter @repo/ui generate:tokens
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveActiveTheme } from "./resolve-active-theme.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "src/project/generated-tokens.css");
const genPath = join(root, "src/generate/to-css-vars.ts");

const { id, path: themePath, theme } = await resolveActiveTheme(root);

const genMod = await import(pathToFileURL(genPath).href);
const css = genMod.themeToCssVars(theme);
writeFileSync(out, css);
console.log(
  `Wrote ${out} (theme=${theme.name}, id=${id}, from=${themePath})`,
);
