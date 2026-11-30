/**
 * Build + start apps/web for header / F-01 HTTP tests.
 * Server is stopped in after(); never left running (KIT-0027).
 */
import { spawn, spawnSync } from "node:child_process";
import {
  closeSync,
  existsSync,
  openSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { authTestEnv } from "./auth-test-env.mjs";
import { connectionUrl, LOGIN, resolveTestPassword } from "./db-test.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const repoRoot = join(__dirname, "../..");
export const webRoot = join(repoRoot, "template/apps/web");
export const templateRoot = join(repoRoot, "template");

/** Next 16 refuses a second `next dev` in the same project dir — serialize starters. */
const WEB_DEV_MUTEX = join(webRoot, ".phardev-web-dev.lock");

function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * Exclusive mutex for `next dev` on `webRoot` (parallel ui-lab-* suites).
 * @returns {Promise<() => void>} release
 */
async function acquireWebDevMutex() {
  const started = Date.now();
  // Browser + screens suites can each hold next for several minutes.
  while (Date.now() - started < 600_000) {
    try {
      const fd = openSync(WEB_DEV_MUTEX, "wx");
      writeSync(fd, String(process.pid));
      closeSync(fd);
      return () => {
        try {
          unlinkSync(WEB_DEV_MUTEX);
        } catch {
          /* already released */
        }
      };
    } catch {
      let holder = 0;
      try {
        holder = Number(readFileSync(WEB_DEV_MUTEX, "utf8").trim());
      } catch {
        holder = 0;
      }
      if (!pidAlive(holder)) {
        try {
          unlinkSync(WEB_DEV_MUTEX);
        } catch {
          /* raced */
        }
        continue;
      }
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw new Error("web-server: timed out waiting for next-dev mutex");
}

/**
 * Dogfood package.json for template/ (jinja is Copier source of truth).
 * gitignored — see .gitignore.
 */
function ensureTemplatePackageJson() {
  const pkgPath = join(templateRoot, "package.json");
  if (existsSync(pkgPath)) return;
  writeFileSync(
    pkgPath,
    `${JSON.stringify(
      {
        name: "phardev-kit-template",
        private: true,
        packageManager: "pnpm@9.15.9",
        scripts: {
          lint: "turbo run lint",
          typecheck: "turbo run typecheck",
        },
        devDependencies: {
          "@types/node": "22.15.29",
          "@types/react": "19.2.18",
          "@types/react-dom": "19.2.3",
          eslint: "9.27.0",
          next: "16.4.6",
          react: "19.2.0",
          "react-dom": "19.2.0",
          turbo: "2.5.3",
          typescript: "5.8.3",
        },
      },
      null,
      2,
    )}\n`,
  );
}

/**
 * Dogfood kit.config.ts (jinja is Copier source of truth).
 * Required so apps/web instrumentation can boot appRoles (#98)
 * and audit.extraMetaKeys (#107 / 026). gitignored — see .gitignore.
 * Always rewritten so shape stays aligned with instrumentation / createCore.
 */
export function ensureTemplateKitConfig() {
  const configPath = join(templateRoot, "kit.config.ts");
  writeFileSync(
    configPath,
    `/** Dogfood only — Copier renders kit.config.ts.jinja in real projects. */
export const kitConfig = {
  appRoles: ["member", "admin"] as readonly string[],
  auth: {
    totpIssuer: "phardev",
  },
  timeouts: {
    actionMs: 30_000,
    apiRouteMs: 30_000,
    transaction: {
      app: "28s",
      auth_svc: "28s",
      worker: "298s",
    },
  },
  ui: { activeTheme: "default" },
  audit: {
    extraMetaKeys: {} as Readonly<
      Record<
        string,
        (
          | { type: "string"; max?: number }
          | { type: "uuid" }
          | { type: "uuid[]"; maxItems?: number }
          | { type: "int"; min?: number; max?: number }
          | { type: "string[]"; maxItems?: number; maxLen?: number }
        ) & { dataClass: "interne" | "personnel" | "sensible" }
      >
    >,
  },
};
`,
  );
}

/** Resolve `pnpm` even when spawnSync PATH lacks the action-setup shim. */
function pnpmBin() {
  const home = process.env.PNPM_HOME;
  if (home && existsSync(join(home, "pnpm"))) return join(home, "pnpm");
  return "pnpm";
}

/** pnpm install in template workspace so Turbopack finds a real next package. */
export function ensureWebDeps() {
  ensureTemplatePackageJson();
  ensureTemplateKitConfig();
  const nextLink = join(templateRoot, "node_modules/next");
  // Reject kit-root symlinks — Turbopack root is template/ (hermetic).
  if (existsSync(nextLink)) {
    const resolved = spawnSync("readlink", [nextLink], { encoding: "utf8" });
    const target = (resolved.stdout || "").trim();
    if (
      target &&
      !target.startsWith(".pnpm/") &&
      !target.startsWith("node_modules/")
    ) {
      rmSync(nextLink, { force: true });
    }
  }
  // Always install — picks up new workspace packages (e.g. @repo/ui).
  const result = spawnSync(pnpmBin(), ["install"], {
    cwd: templateRoot,
    encoding: "utf8",
    env: process.env,
  });
  if (result.status !== 0) {
    throw new Error(
      `template pnpm install failed:\n${result.stdout}\n${result.stderr}`,
    );
  }
  // pnpm may nest workspace links under apps/*; next must resolve from template/.
  const nextPkg = join(templateRoot, "node_modules/next");
  if (!existsSync(nextPkg)) {
    throw new Error(
      `template pnpm install left next unlinked (expected ${nextPkg})`,
    );
  }
}

export function webTestEnv(port) {
  resolveTestPassword();
  const auth = authTestEnv();
  return {
    ...auth,
    DATABASE_URL: connectionUrl(LOGIN.app),
    AUTH_DATABASE_URL: connectionUrl(LOGIN.auth),
    WEB_APP_URL: `http://127.0.0.1:${port}`,
    BETTER_AUTH_URL: `http://127.0.0.1:${port}`,
    BETTER_AUTH_TRUSTED_ORIGINS: `http://127.0.0.1:${port}`,
    WEB_COMFORT_REDIRECTS: "0",
    NODE_ENV: "production",
  };
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      if (!addr || typeof addr === "string") {
        srv.close();
        reject(new Error("port alloc failed"));
        return;
      }
      const { port } = addr;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

/**
 * @param {{ port?: number, env?: Record<string, string> }} [opts]
 */
export async function startWebServer(opts = {}) {
  ensureWebDeps();
  const port = opts.port ?? (await freePort());
  const env = { ...process.env, ...webTestEnv(port), ...opts.env };

  // Prefer template-local next binary (pnpm workspace).
  const nextBin = existsSync(join(templateRoot, "node_modules/next/dist/bin/next"))
    ? join(templateRoot, "node_modules/next/dist/bin/next")
    : join(repoRoot, "node_modules/next/dist/bin/next");

  const build = spawn(process.execPath, [nextBin, "build"], {
    cwd: webRoot,
    env,
    encoding: "utf8",
  });
  let buildOut = "";
  build.stdout?.on("data", (c) => {
    buildOut += c;
  });
  build.stderr?.on("data", (c) => {
    buildOut += c;
  });
  const buildCode = await new Promise((resolve) => build.on("exit", resolve));
  if (buildCode !== 0) {
    throw new Error(`next build failed:\n${buildOut}`);
  }

  const child = spawn(
    process.execPath,
    [nextBin, "start", "-H", "127.0.0.1", "-p", String(port)],
    { cwd: webRoot, env, stdio: ["ignore", "pipe", "pipe"] },
  );

  let ready = false;
  const started = Date.now();
  while (!ready && Date.now() - started < 90_000) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/login`);
      if (res.status > 0) ready = true;
    } catch {
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  if (!ready) {
    child.kill("SIGTERM");
    throw new Error("web server did not become ready");
  }

  return {
    port,
    baseUrl: `http://127.0.0.1:${port}`,
    async stop() {
      child.kill("SIGTERM");
      await new Promise((r) => child.on("exit", r));
      rmSync(join(webRoot, ".next"), { recursive: true, force: true });
    },
  };
}

/**
 * Start `next dev` (build mode = development) for /ui-lab render checks.
 * @param {{ port?: number, env?: Record<string, string> }} [opts]
 */
export async function startWebDevServer(opts = {}) {
  ensureWebDeps();
  const releaseMutex = await acquireWebDevMutex();
  const port = opts.port ?? (await freePort());
  const env = {
    ...process.env,
    ...webTestEnv(port),
    NODE_ENV: "development",
    ...opts.env,
  };

  const nextBin = existsSync(join(templateRoot, "node_modules/next/dist/bin/next"))
    ? join(templateRoot, "node_modules/next/dist/bin/next")
    : join(repoRoot, "node_modules/next/dist/bin/next");

  // Drop a stale Next lock so a leftover `next dev` (ui:preview / prior test)
  // does not make this spawn exit immediately while our port stays dark.
  rmSync(join(webRoot, ".next/dev/lock"), { force: true });

  let serverOut = "";
  const child = spawn(
    process.execPath,
    [nextBin, "dev", "-H", "127.0.0.1", "-p", String(port)],
    { cwd: webRoot, env, stdio: ["ignore", "pipe", "pipe"] },
  );
  child.stdout?.on("data", (c) => {
    serverOut += c;
  });
  child.stderr?.on("data", (c) => {
    serverOut += c;
  });

  let ready = false;
  const started = Date.now();
  while (!ready && Date.now() - started < 120_000) {
    if (child.exitCode !== null) break;
    try {
      const res = await fetch(`http://127.0.0.1:${port}/ui-lab`);
      if (res.status === 200) ready = true;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  if (!ready) {
    child.kill("SIGTERM");
    releaseMutex();
    throw new Error(
      `web dev server did not become ready on /ui-lab (exit=${child.exitCode})\n${serverOut.slice(-4000)}`,
    );
  }

  return {
    port,
    baseUrl: `http://127.0.0.1:${port}`,
    async stop() {
      try {
        child.kill("SIGTERM");
        await new Promise((r) => child.on("exit", r));
      } finally {
        releaseMutex();
      }
    },
  };
}
