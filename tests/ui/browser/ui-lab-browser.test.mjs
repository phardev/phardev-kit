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
} from "../../../template/packages/ui/src/tokens/index.ts";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../../helpers/db-test.mjs";
import { startWebDevServer } from "../../helpers/web-server.mjs";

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

/**
 * @param {import("playwright").Page} page
 * @param {string} message
 */
async function assertAxeClean(page, message) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  assert.deepEqual(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target),
    })),
    [],
    `${message}:\n${JSON.stringify(results.violations, null, 2)}`,
  );
}

/** @param {import("playwright").Page} page */
async function activeTestId(page) {
  return page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? null);
}

test("v1.1 tactile et aéré: soft surfaces, page grid, white cards (no hard border)", async () => {
  assert.ok(context);
  assert.ok(server);
  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  const grid = await page
    .locator("main.ui-page-grid")
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  assert.match(grid, /linear-gradient/);

  const card = page.getByTestId("ui-lab-card");
  const style = await card.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      shadow: cs.boxShadow,
      border: cs.borderTopColor,
      radius: Number.parseFloat(cs.borderTopLeftRadius),
    };
  });
  assert.notEqual(style.shadow, "none", "card has a soft shadow");
  assert.match(style.border, /rgba\(0, 0, 0, 0\)|transparent/, "card border is transparent");
  assert.equal(style.radius, 24, "card radius = 2xl (24px)");

  // Page background is cool gray, surface (card) is white: they differ.
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const cardBg = await card.evaluate((el) => getComputedStyle(el).backgroundColor);
  assert.notEqual(bg, cardBg);

  await page.close();
});

test("Table density: comfortable default is taller than opt-in compact", async () => {
  assert.ok(context);
  assert.ok(server);
  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  const comfortable = page.getByTestId("ui-lab-table-comfortable");
  const compact = page.getByTestId("ui-lab-table-compact");
  const rowHeight = async (table) =>
    (await table.locator("tbody tr").first().boundingBox())?.height ?? 0;
  const headHeight = async (table) =>
    (await table.locator("thead th").first().boundingBox())?.height ?? 0;

  const comfy = await rowHeight(comfortable);
  const dense = await rowHeight(compact);
  assert.ok(comfy >= 64, `comfortable row ${comfy}px`);
  assert.ok(dense < comfy - 16, `compact row ${dense}px vs comfortable ${comfy}px`);
  assert.ok((await headHeight(comfortable)) > (await headHeight(compact)));

  const densityOf = (table) =>
    table.evaluate((el) => el.closest("[data-density]")?.getAttribute("data-density") ?? null);
  assert.equal(await densityOf(comfortable), "comfortable");
  assert.equal(await densityOf(compact), "compact");
  assert.equal(
    await comfortable.evaluate((el) => {
      const box = el.closest("[data-density]");
      return box ? getComputedStyle(box).borderTopColor : null;
    }),
    "rgba(0, 0, 0, 0)",
    "table container has no hard border",
  );

  await page.close();
});

test("Search Input: pill + leading search icon; trailing slot", async () => {
  assert.ok(context);
  assert.ok(server);
  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  const search = page.getByTestId("ui-lab-search-input");
  assert.ok(
    (await search.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius))) > 100,
  );
  const leftPad = await search.evaluate((el) => Number.parseFloat(getComputedStyle(el).paddingLeft));
  assert.ok(leftPad >= 40, `room for the icon: ${leftPad}px`);
  const slots = (testId) =>
    page.getByTestId(testId).evaluate((el) => ({
      leading: el.parentElement?.querySelectorAll(':scope > [data-slot="input-leading"] svg').length,
      trailing: el.parentElement?.querySelectorAll(':scope > [data-slot="input-trailing"]').length,
    }));
  assert.deepEqual(await slots("ui-lab-search-input"), { leading: 1, trailing: 0 });
  assert.deepEqual(await slots("ui-lab-trailing-input"), { leading: 0, trailing: 1 });

  await page.close();
});

test("SegmentedControl: radiogroup semantics, roving tabindex, arrows / Home / End", async () => {
  assert.ok(context);
  assert.ok(server);
  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  const group = page.getByTestId("ui-lab-segmented");
  assert.equal(await group.getAttribute("role"), "radiogroup");
  assert.equal(await group.getAttribute("aria-label"), "Période");
  assert.equal(await group.getByRole("radio").count(), 3);
  assert.equal(
    await page.getByTestId("ui-lab-segmented-semaine").getAttribute("aria-checked"),
    "true",
  );
  assert.deepEqual(
    await group.getByRole("radio").evaluateAll((els) => els.map((e) => e.getAttribute("tabindex"))),
    ["-1", "0", "-1"],
  );

  await focusByTestId(page, "ui-lab-segmented-semaine");
  await page.keyboard.press("ArrowRight");
  assert.equal(await activeTestId(page), "ui-lab-segmented-mois");
  assert.equal(await page.getByTestId("ui-lab-segmented-mois").getAttribute("aria-checked"), "true");
  assert.equal(await page.getByTestId("ui-lab-segmented-semaine").getAttribute("aria-checked"), "false");
  await page.keyboard.press("ArrowRight"); // wraps
  assert.equal(await activeTestId(page), "ui-lab-segmented-jour");
  await page.keyboard.press("End");
  assert.equal(await activeTestId(page), "ui-lab-segmented-mois");
  await page.keyboard.press("Home");
  assert.equal(await activeTestId(page), "ui-lab-segmented-jour");
  await page.keyboard.press("ArrowLeft"); // wraps backwards
  assert.equal(await activeTestId(page), "ui-lab-segmented-mois");

  // Pill track + pill selection.
  assert.ok(
    (await group.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius))) > 100,
  );
  await assertAxeClean(page, "axe SegmentedControl");

  await page.close();
});

test("Stepper: aria-labelled −/+, keyboard activation, bounds keep focus", async () => {
  assert.ok(context);
  assert.ok(server);
  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  const group = page.getByTestId("ui-lab-stepper");
  assert.equal(await group.getAttribute("role"), "group");
  assert.equal(await group.getAttribute("aria-label"), "Quantité");
  const dec = page.getByRole("button", { name: /Diminuer — Quantité/ });
  const inc = page.getByRole("button", { name: /Augmenter — Quantité/ });
  const value = page.getByTestId("ui-lab-stepper-value");
  assert.equal(await value.innerText(), "2");

  await focusByTestId(page, "ui-lab-stepper-increment");
  await page.keyboard.press("Enter");
  assert.equal(await value.innerText(), "3");
  await page.keyboard.press("Space");
  assert.equal(await value.innerText(), "4");

  await focusByTestId(page, "ui-lab-stepper-decrement");
  for (let i = 0; i < 6; i++) await page.keyboard.press("Enter");
  assert.equal(await value.innerText(), "0");
  assert.equal(await dec.getAttribute("aria-disabled"), "true");
  assert.equal(await activeTestId(page), "ui-lab-stepper-decrement", "focus kept at the bound");
  await page.keyboard.press("Enter");
  assert.equal(await value.innerText(), "0", "cannot go below min");
  assert.equal(await inc.getAttribute("aria-disabled"), null);

  // Pill buttons.
  assert.ok(
    (await dec.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius))) > 100,
  );
  await assertAxeClean(page, "axe Stepper");

  await page.close();
});

test("Slider: role=slider keyboard (arrows, Home/End), aria-valuenow tracks value", async () => {
  assert.ok(context);
  assert.ok(server);
  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  const thumb = page.getByRole("slider", { name: "Volume" });
  assert.equal(await thumb.getAttribute("aria-valuenow"), "40");
  assert.equal(await thumb.getAttribute("aria-valuemin"), "0");
  assert.equal(await thumb.getAttribute("aria-valuemax"), "100");

  await focusByTestId(page, "ui-lab-slider-thumb");
  await page.keyboard.press("ArrowRight");
  assert.equal(await thumb.getAttribute("aria-valuenow"), "45");
  assert.equal(await page.getByTestId("ui-lab-slider-value").innerText(), "45");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await thumb.getAttribute("aria-valuenow"), "35");
  await page.keyboard.press("End");
  assert.equal(await thumb.getAttribute("aria-valuenow"), "100");
  await page.keyboard.press("Home");
  assert.equal(await thumb.getAttribute("aria-valuenow"), "0");
  assert.ok(
    (await thumb.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius))) > 10,
  );
  await assertAxeClean(page, "axe Slider");

  await page.close();
});

test("Button loading: aria-busy, inline Spinner, no pointer / key re-trigger, axe clean", async () => {
  assert.ok(context);
  assert.ok(server);
  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  // Always-loading demo.
  const busy = page.getByTestId("ui-lab-button-loading-static");
  assert.equal(await busy.getAttribute("aria-busy"), "true");
  assert.equal(await busy.evaluate((el) => getComputedStyle(el).pointerEvents), "none");
  assert.equal(await busy.locator("span.animate-spin, span[class*='animate-spin']").count(), 1);
  assert.equal(await busy.getAttribute("disabled"), null, "stays focusable");
  assert.equal(
    await busy.getByRole("status").count(),
    0,
    "spinner is decorative inside the button (aria-busy carries the state)",
  );

  // Interactive demo: click → busy → settles.
  const save = page.getByTestId("ui-lab-button-loading");
  assert.equal(await save.getAttribute("aria-busy"), null);
  await focusByTestId(page, "ui-lab-button-loading");
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () => document.querySelector('[data-testid="ui-lab-button-loading"]')?.getAttribute("aria-busy") === "true",
  );
  assert.match(await save.innerText(), /Enregistrement/);
  // Enter while loading is inert (still the same single run).
  await page.keyboard.press("Enter");
  await assertAxeClean(page, "axe Button loading");
  await page.waitForFunction(
    () => document.querySelector('[data-testid="ui-lab-button-loading"]')?.getAttribute("aria-busy") === null,
    undefined,
    { timeout: 5000 },
  );
  assert.match(await save.innerText(), /Enregistrer/);

  await page.close();
});

test("press feedback: active scale 0.97 on Button; motion under 300ms with ease-out curve", async () => {
  assert.ok(context);
  assert.ok(server);
  const page = await context.newPage();
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });

  const btn = page.getByTestId("ui-lab-witness-primary-default");
  const info = await btn.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      duration: Math.max(...cs.transitionDuration.split(",").map((d) => Number.parseFloat(d))),
      timing: cs.transitionTimingFunction,
    };
  });
  assert.ok(info.duration > 0 && info.duration < 0.3, `transition ${info.duration}s`);
  assert.match(info.timing, /cubic-bezier\(0\.23, 1, 0\.32, 1\)/);

  const box = await btn.boundingBox();
  assert.ok(box);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForFunction(
    (id) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      return el ? Number.parseFloat(getComputedStyle(el).scale) < 1 : false;
    },
    "ui-lab-witness-primary-default",
  );
  const scale = await btn.evaluate((el) => Number.parseFloat(getComputedStyle(el).scale));
  assert.ok(Math.abs(scale - 0.97) < 0.02, `press scale ${scale}`);
  await page.mouse.up();

  await page.close();
});
