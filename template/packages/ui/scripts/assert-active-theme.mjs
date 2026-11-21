/**
 * Fail closed if kitConfig.ui.activeTheme points at a missing theme file.
 * Used at web startup (instrumentation) — file existence only (no TS import).
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  findKitConfigPath,
  loadActiveThemeId,
  resolveThemeModulePath,
} from "./resolve-active-theme.mjs";

/**
 * @param {string} [uiRoot]
 * @param {string} [searchFrom]
 * @returns {Promise<string>} resolved theme id
 */
export async function assertActiveThemeResolves(
  uiRoot = join(dirname(fileURLToPath(import.meta.url)), ".."),
  searchFrom = uiRoot,
) {
  const configPath = findKitConfigPath(searchFrom);
  const id = await loadActiveThemeId(configPath);
  const path = resolveThemeModulePath(uiRoot, id);
  return { id, path };
}
