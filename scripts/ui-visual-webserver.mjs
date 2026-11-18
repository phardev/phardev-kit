#!/usr/bin/env node
/**
 * Web server for `pnpm test:ui:visual` (Playwright `webServer.command`).
 *
 * Syncs disposable-DB login passwords, starts `next dev` on a fixed port
 * (UI_VISUAL_PORT, default 4173) via the same helper as the node:test UI suites,
 * then stays alive until SIGTERM / SIGINT. The disposable DB must already be up
 * (`pnpm db:test:up`) — this script never starts or stops it.
 */
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../tests/helpers/db-test.mjs";
import { startWebDevServer } from "../tests/helpers/web-server.mjs";

export const DEFAULT_UI_VISUAL_PORT = 4173;

const port = Number(process.env.UI_VISUAL_PORT ?? DEFAULT_UI_VISUAL_PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`ui-visual-webserver — invalid UI_VISUAL_PORT: ${process.env.UI_VISUAL_PORT}`);
  process.exit(1);
}

resolveTestPassword();
await syncLoginPasswords();
const server = await startWebDevServer({ port });
console.log(`UI_VISUAL_BASE_URL=${server.baseUrl}`);
console.log(`Listening on ${server.baseUrl}`);

let stopping = false;
async function shutdown(code) {
  if (stopping) return;
  stopping = true;
  try {
    await server.stop();
    await closeDbHelpers();
  } finally {
    process.exit(code);
  }
}

process.on("SIGTERM", () => void shutdown(0));
process.on("SIGINT", () => void shutdown(0));

// Keep the event loop alive.
setInterval(() => {}, 1 << 30);
