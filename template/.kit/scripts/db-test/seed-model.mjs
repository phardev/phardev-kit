/**
 * Apply project-declared model seed once before TEMPLATE clones (KIT-0015).
 * Path comes from kit.config.ts → dbTest.modelSeed (relative to project root).
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  DB_NAME,
  LOGIN,
  connectionUrl,
  getProjectRoot,
  resolveTestPassword,
} from "./env.mjs";

/**
 * @param {{ seedPath?: string }} [opts]
 * @returns {Promise<{ applied: boolean, seed: string | null, reason?: string }>}
 */
export async function applyModelSeed(opts = {}) {
  resolveTestPassword();
  const seedRel =
    opts.seedPath !== undefined
      ? opts.seedPath.trim() || null
      : await resolveSeedFromKitConfig();
  if (!seedRel) {
    return { applied: false, seed: null, reason: "empty-seed" };
  }

  const root = getProjectRoot();
  const script = join(root, seedRel);
  if (!existsSync(script)) {
    throw new Error(`dbTest.modelSeed not found: ${seedRel}`);
  }

  const args = script.endsWith(".ts")
    ? ["--experimental-strip-types", script]
    : [script];
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    encoding: "utf8",
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: connectionUrl(LOGIN.app, DB_NAME),
      AUTH_DATABASE_URL: connectionUrl(LOGIN.auth, DB_NAME),
      PHARDEV_MODEL_SEED: "1",
    },
  });
  if (result.status !== 0) {
    throw new Error(`model seed failed (${seedRel}) exit ${result.status}`);
  }
  return { applied: true, seed: seedRel };
}

/** @returns {Promise<string | null>} */
async function resolveSeedFromKitConfig() {
  const root = getProjectRoot();
  const candidates = ["kit.config.ts", "kit.config.mjs", "kit.config.js"];
  const hit = candidates.map((f) => join(root, f)).find((p) => existsSync(p));
  if (!hit) return null;

  const mod = await import(pathToFileURL(hit).href);
  const cfg = mod.kitConfig ?? mod.default;
  const seed = cfg?.dbTest?.modelSeed;
  if (typeof seed !== "string" || seed.trim() === "") return null;
  return seed.trim();
}
