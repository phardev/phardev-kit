/**
 * /ui-lab browser suite (shared next dev + Playwright):
 * - getComputedStyle vs theme tokens (no circular @theme)
 * - axe WCAG AA via Lot 5 harness (@axe-core/playwright)
 * - keyboard: Combobox, DropdownMenu, Dialog, DatePicker
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import AxeBuilder from "@axe-core/playwright";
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

/** Same tags as template/e2e/smoke/*.smoke.spec.ts (Lot 5). */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** @type {Awaited<ReturnType<typeof startWebDevServer>> | null} */
let server = null;
/** @type {import("playwright").Browser | null} */
let browser = null;
/** @type {import("playwright").BrowserContext | null} */
let context = null;

/**
 * @param {string} value
 * @param {string} label
 */
function assertOpaqueColor(value, label) {
  assert.ok(value, `${label}: empty computed color`);
  assert.notEqual(value, "transparent", `${label}: transparent`);
  assert.notEqual(value, "rgba(0, 0, 0, 0)", `${label}: fully transparent`);
  assert.match(
    value,
    /^(rgb|rgba|oklch|color|lab|lch)\(/,
    `${label}: unexpected ${value}`,
  );
  assert.doesNotMatch(value, /\/\s*0(\.0+)?\)$/, `${label}: zero alpha`);
}

before(async () => {
  await syncLoginPasswords();
  server = await startWebDevServer();
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ headless: true });
  // AxeBuilder requires pages from an explicit BrowserContext (not browser.newPage).
  context = await browser.newContext();
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.stop();
  await closeDbHelpers();
});

/**
 * Resolve `var(--token-color-<token>)` as a computed color inside the panel.
 * (Browsers may serialize registered custom properties as lab/oklch — compare
 * computed colors only; oklch source strings are asserted in tokens.test.mjs.)
 * @param {import("playwright").Locator} panel
 * @param {string} token
 */
function probeTokenColor(panel, token) {
  return panel.evaluate((node, name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(--token-color-${name})`;
    node.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
}

/**
 * @param {import("playwright").Page} page
 * @param {string} themeName
 */
async function assertThemeWitnesses(page, themeName) {
  const panel = page.locator(`[data-testid="ui-lab-theme-${themeName}"]`);
  const primary = await page
    .locator(`[data-testid="ui-lab-witness-primary-${themeName}"]`)
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const fg = await page
    .locator(`[data-testid="ui-lab-witness-fg-${themeName}"]`)
    .evaluate((el) => getComputedStyle(el).color);
  const bg = await panel.evaluate((el) => getComputedStyle(el).backgroundColor);
  const border = await page
    .locator(`[data-testid="ui-lab-witness-muted-${themeName}"]`)
    .evaluate((el) => getComputedStyle(el).borderTopColor);

  assertOpaqueColor(primary, `${themeName} primary bg`);
  assertOpaqueColor(fg, `${themeName} fg`);
  assertOpaqueColor(bg, `${themeName} panel bg`);
  assertOpaqueColor(border, `${themeName} border`);

  assert.equal(primary, await probeTokenColor(panel, "primary"), `${themeName} primary`);
  assert.equal(fg, await probeTokenColor(panel, "foreground"), `${themeName} fg`);
  assert.equal(bg, await probeTokenColor(panel, "background"), `${themeName} bg`);
  assert.equal(border, await probeTokenColor(panel, "border"), `${themeName} border`);
}

/**
 * @param {import("playwright").Page} page
 * @param {string} testId
 */
async function focusByTestId(page, testId) {
  const el = page.getByTestId(testId);
  await el.focus();
  assert.equal(
    await page.evaluate(
      (id) => document.activeElement?.getAttribute("data-testid"),
      testId,
    ),
    testId,
  );
  return el;
}

/**
 * Radix restores focus asynchronously after dismiss — poll until stable.
 * @param {import("playwright").Page} page
 * @param {string} testId
 */
async function assertFocusReturned(page, testId) {
  await page.waitForFunction(
    (id) => document.activeElement?.getAttribute("data-testid") === id,
    testId,
    { timeout: 3000 },
  );
}

test("dev CSP emits unsafe-eval; /ui-lab computed styles match tokens", async () => {
  assert.ok(server);
  assert.ok(context);

  const cspRes = await fetch(`${server.baseUrl}/ui-lab`);
  assert.equal(cspRes.status, 200);
  const csp = cspRes.headers.get("content-security-policy") ?? "";
  assert.match(csp, /script-src[^;]*'unsafe-eval'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);
  assert.match(csp, /font-src[^;]*'self'/);

  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  await assertThemeWitnesses(page, "default");
  await assertThemeWitnesses(page, "example");

  // Source theme strings (oklch) are rendered for debugging / regression.
  await assert.match(
    await page.getByTestId("ui-lab-token-default").innerText(),
    new RegExp(defaultTheme.color.primary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
  );
  assert.match(defaultTheme.color.primary, /^oklch\(/);
  assert.match(exampleTheme.color.primary, /^oklch\(/);
  assert.notEqual(defaultTheme.color.primary, exampleTheme.color.primary);

  const defaultPrimary = await page
    .locator('[data-testid="ui-lab-witness-primary-default"]')
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const examplePrimary = await page
    .locator('[data-testid="ui-lab-witness-primary-example"]')
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  assert.notEqual(defaultPrimary, examplePrimary);

  await page.close();
});

test("axe WCAG AA on /ui-lab (default + example scopes)", async () => {
  assert.ok(server);
  assert.ok(context);

  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });
  assert.ok(await page.getByTestId("ui-lab-theme-default").isVisible());
  assert.ok(await page.getByTestId("ui-lab-example-scope").isVisible());

  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  assert.deepEqual(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target),
    })),
    [],
    `axe violations:\n${JSON.stringify(results.violations, null, 2)}`,
  );

  await page.close();
});

test("DropdownMenu: Escape / focus return; trigger not full-width", async () => {
  assert.ok(server);
  assert.ok(context);

  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  const trigger = await focusByTestId(page, "ui-lab-menu");
  const triggerBox = await trigger.boundingBox();
  assert.ok(triggerBox);
  const viewport = page.viewportSize();
  assert.ok(viewport);
  assert.ok(
    triggerBox.width < viewport.width * 0.5,
    `menu trigger should be content-width, got ${triggerBox.width}px`,
  );

  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu");
  assert.ok(await menu.isVisible());
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  assert.ok(await menu.isHidden());
  await assertFocusReturned(page, "ui-lab-menu");

  await page.close();
});

test("Dialog: Escape returns focus to trigger", async () => {
  assert.ok(server);
  assert.ok(context);

  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  await focusByTestId(page, "ui-lab-dialog-trigger");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  assert.ok(await dialog.isVisible());
  await page.keyboard.press("Escape");
  assert.ok(await dialog.isHidden());
  await assertFocusReturned(page, "ui-lab-dialog-trigger");

  await page.close();
});

test("Combobox: ArrowDown/Enter select, Escape restores focus", async () => {
  assert.ok(server);
  assert.ok(context);

  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  const trigger = await focusByTestId(page, "ui-lab-combobox");
  await page.keyboard.press("ArrowDown");
  const listbox = page.getByRole("listbox");
  assert.ok(await listbox.isVisible());

  const search = page.getByRole("combobox", { name: /rechercher/i });
  assert.ok(await search.isVisible());
  await search.press("ArrowDown");
  await search.press("Enter");

  assert.ok(await listbox.isHidden());
  await assertFocusReturned(page, "ui-lab-combobox");
  assert.match(await trigger.innerText(), /Poire|Pomme|Cerise|Fraise|Pêche/);

  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  assert.ok(await listbox.isVisible());
  await page.keyboard.press("Escape");
  assert.ok(await listbox.isHidden());
  await assertFocusReturned(page, "ui-lab-combobox");

  await page.close();
});

test("DatePicker: Escape returns focus to trigger", async () => {
  assert.ok(server);
  assert.ok(context);

  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  await focusByTestId(page, "ui-lab-datepicker-trigger");
  await page.keyboard.press("Enter");
  const prevMonth = page.getByRole("button", { name: "Mois précédent" });
  assert.ok(await prevMonth.isVisible());

  await page.keyboard.press("Escape");
  assert.ok(await prevMonth.isHidden());
  await assertFocusReturned(page, "ui-lab-datepicker-trigger");

  await page.close();
});
