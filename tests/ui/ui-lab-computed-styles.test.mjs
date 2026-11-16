/**
 * /ui-lab getComputedStyle must match theme tokens for default + example.
 * Fails if @theme maps circularly (--color-bg: var(--color-bg) → transparent).
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  defaultTheme,
  exampleTheme,
} from "../../template/packages/ui/src/tokens/index.ts";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { startWebDevServer } from "../helpers/web-server.mjs";

resolveTestPassword();

/** @type {Awaited<ReturnType<typeof startWebDevServer>> | null} */
let server = null;
/** @type {import("playwright").Browser | null} */
let browser = null;

/** @param {string} hex */
function hexToRgb(hex) {
  const raw = hex.replace("#", "");
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  const n = Number.parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgb(${r}, ${g}, ${b})`;
}

/** @param {string} value */
function assertOpaqueColor(value, label) {
  assert.ok(value, `${label}: empty computed color`);
  assert.notEqual(value, "transparent", `${label}: transparent`);
  assert.notEqual(value, "rgba(0, 0, 0, 0)", `${label}: fully transparent`);
  assert.match(value, /^rgba?\(/, `${label}: unexpected ${value}`);
}

before(async () => {
  await syncLoginPasswords();
  server = await startWebDevServer();
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ headless: true });
});

after(async () => {
  if (browser) await browser.close();
  if (server) await server.stop();
  await closeDbHelpers();
});

/**
 * @param {import("playwright").Page} page
 * @param {string} themeName
 * @param {{ primary: string, fg: string, bg: string, border: string }} colors
 */
async function assertThemeWitnesses(page, themeName, colors) {
  const primary = await page
    .locator(`[data-testid="ui-lab-witness-primary-${themeName}"]`)
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const fg = await page
    .locator(`[data-testid="ui-lab-witness-fg-${themeName}"]`)
    .evaluate((el) => getComputedStyle(el).color);
  const panel = page.locator(`[data-testid="ui-lab-theme-${themeName}"]`);
  const bg = await panel.evaluate((el) => getComputedStyle(el).backgroundColor);
  const border = await page
    .locator(`[data-testid="ui-lab-witness-muted-${themeName}"]`)
    .evaluate((el) => getComputedStyle(el).borderTopColor);

  assertOpaqueColor(primary, `${themeName} primary bg`);
  assertOpaqueColor(fg, `${themeName} fg`);
  assertOpaqueColor(bg, `${themeName} panel bg`);
  assertOpaqueColor(border, `${themeName} border`);

  assert.equal(primary, hexToRgb(colors.primary), `${themeName} primary`);
  assert.equal(fg, hexToRgb(colors.fg), `${themeName} fg`);
  assert.equal(bg, hexToRgb(colors.bg), `${themeName} bg`);
  assert.equal(border, hexToRgb(colors.border), `${themeName} border`);
}

test("dev CSP emits unsafe-eval; /ui-lab computed styles match tokens", async () => {
  assert.ok(server);
  assert.ok(browser);

  const cspRes = await fetch(`${server.baseUrl}/ui-lab`);
  assert.equal(cspRes.status, 200);
  const csp = cspRes.headers.get("content-security-policy") ?? "";
  assert.match(csp, /script-src[^;]*'unsafe-eval'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);

  const page = await browser.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  await assertThemeWitnesses(page, "default", {
    primary: defaultTheme.color.primary,
    fg: defaultTheme.color.fg,
    bg: defaultTheme.color.bg,
    border: defaultTheme.color.border,
  });
  await assertThemeWitnesses(page, "example", {
    primary: exampleTheme.color.primary,
    fg: exampleTheme.color.fg,
    bg: exampleTheme.color.bg,
    border: exampleTheme.color.border,
  });

  await page.close();
});
