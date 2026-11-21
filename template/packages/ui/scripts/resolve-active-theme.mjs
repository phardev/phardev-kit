/**
 * Resolve kitConfig.ui.activeTheme → Theme module (KIT-0020 / kit-proposal 010).
 *
 * Order:
 *   1. packages/ui/src/project/<id>-theme.ts
 *   2. packages/ui/src/project/themes/<id>.ts
 *   3. packages/ui/src/tokens/themes/<id>.ts (kit)
 *
 * Export: `<id>Theme` (camelCase), else `theme`, else `default`.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const THEME_ID_RE = /^[a-z][a-z0-9-]*$/;

/** @param {string} id */
export function themeExportName(id) {
  const camel = id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
  return `${camel}Theme`;
}

/** @param {string} startDir */
export function findKitConfigPath(startDir) {
  let dir = startDir;
  for (;;) {
    for (const name of ["kit.config.ts", "kit.config.mjs", "kit.config.js"]) {
      const p = join(dir, name);
      if (existsSync(p)) return p;
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * @param {string | null} configPath
 * @returns {Promise<string>}
 */
export async function loadActiveThemeId(configPath) {
  if (!configPath) return "default";

  if (configPath.endsWith(".ts")) {
    const src = readFileSync(configPath, "utf8");
    const m = src.match(/\bactiveTheme\s*:\s*["']([a-z][a-z0-9-]*)["']/);
    return m ? m[1] : "default";
  }

  const mod = await import(pathToFileURL(configPath).href);
  const cfg = mod.kitConfig ?? mod.default;
  const id = cfg?.ui?.activeTheme;
  if (id == null || id === "") return "default";
  if (typeof id !== "string" || !THEME_ID_RE.test(id)) {
    throw new Error(
      `kit.config ui.activeTheme invalid: ${JSON.stringify(id)} (expected /^[a-z][a-z0-9-]*$/)`,
    );
  }
  return id;
}

/**
 * @param {string} uiRoot
 * @param {string} themeId
 * @returns {string}
 */
export function resolveThemeModulePath(uiRoot, themeId) {
  if (!THEME_ID_RE.test(themeId)) {
    throw new Error(
      `Invalid theme id ${JSON.stringify(themeId)} (expected /^[a-z][a-z0-9-]*$/)`,
    );
  }
  const candidates = [
    join(uiRoot, "src/project", `${themeId}-theme.ts`),
    join(uiRoot, "src/project/themes", `${themeId}.ts`),
    join(uiRoot, "src/tokens/themes", `${themeId}.ts`),
  ];
  const hit = candidates.find((p) => existsSync(p));
  if (!hit) {
    throw new Error(
      `Theme "${themeId}" not found. Tried:\n${candidates.map((p) => `  - ${p}`).join("\n")}`,
    );
  }
  return hit;
}

/**
 * @param {string} modulePath
 * @param {string} themeId
 */
export async function loadThemeModule(modulePath, themeId) {
  const mod = await import(pathToFileURL(modulePath).href);
  const named = themeExportName(themeId);
  const theme = mod[named] ?? mod.theme ?? mod.default;
  if (!theme || typeof theme !== "object" || !theme.color || !theme.name) {
    throw new Error(
      `Theme module ${modulePath} must export \`${named}\`, \`theme\`, or \`default\` (Theme shape with name + color)`,
    );
  }
  return theme;
}

/**
 * @param {string} uiRoot
 * @param {string} [searchFrom]
 * @returns {Promise<{ id: string, path: string, theme: object }>}
 */
export async function resolveActiveTheme(uiRoot, searchFrom = uiRoot) {
  const configPath = findKitConfigPath(searchFrom);
  const id = await loadActiveThemeId(configPath);
  const path = resolveThemeModulePath(uiRoot, id);
  const theme = await loadThemeModule(path, id);
  return { id, path, theme };
}
