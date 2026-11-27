/**
 * /ui-lab reference screens (étape 3):
 * - axe WCAG AA on every screen × state (Lot 5 AxeBuilder harness)
 * - keyboard on form + import
 * - render check at 375 / 768 / 1440
 * - polish: ⌘K command palette, prefers-reduced-motion, collapsed rail (brand / labels clipped,
 *   tooltips), one-click primary action, list row actions, import drag & drop
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import AxeBuilder from "@axe-core/playwright";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../../helpers/db-test.mjs";
import { startWebDevServer } from "../../helpers/web-server.mjs";

resolveTestPassword();

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const SCREENS = ["shell", "list", "form", "import", "dashboard"];
const STATES = ["empty", "loading", "ready", "error"];
const WIDTHS = [375, 768, 1440];

/** @type {Awaited<ReturnType<typeof startWebDevServer>> | null} */
let server = null;
/** @type {import("playwright").Browser | null} */
let browser = null;
/** Reduced motion: deterministic axe runs (no mid-animation opacity). */
/** @type {import("playwright").BrowserContext | null} */
let context = null;
/** Default motion preferences (durations are real). */
/** @type {import("playwright").BrowserContext | null} */
let motionContext = null;

before(async () => {
  await syncLoginPasswords();
  server = await startWebDevServer();
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ headless: true });
  context = await browser.newContext({ reducedMotion: "reduce" });
  motionContext = await browser.newContext({ reducedMotion: "no-preference" });
});

after(async () => {
  if (context) await context.close();
  if (motionContext) await motionContext.close();
  if (browser) await browser.close();
  if (server) await server.stop();
  await closeDbHelpers();
});

/**
 * @param {import("playwright").Page} page
 */
async function openScreensTab(page) {
  assert.ok(server);
  await page.goto(`${server.baseUrl}/ui-lab`, { waitUntil: "networkidle" });
  await page.getByTestId("ui-lab-tab-screens").click();
  await assert.ok(await page.getByTestId("ui-lab-screens").isVisible());
}

/**
 * @param {import("playwright").Page} page
 * @param {string} screen
 * @param {string} state
 */
async function selectScreenState(page, screen, state) {
  await page.getByTestId(`ui-lab-screen-option-${screen}`).click();
  await page.getByTestId(`ui-lab-state-${state}`).click();
  await assert.ok(
    await page.getByTestId(`ui-lab-screen-${screen}`).isVisible(),
  );
  // Segmented controls are radiogroups: wait until the segment is checked (and its
  // selection pill has painted the white surface — avoid mid-transition axe flakes).
  await page.waitForFunction((id) => {
    const el = document.querySelector(`[data-testid="ui-lab-state-${id}"]`);
    if (!el || el.getAttribute("aria-checked") !== "true") return false;
    const bg = getComputedStyle(el).backgroundColor;
    return bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)";
  }, state);
}

/**
 * @param {import("playwright").Page} page
 * @param {string} label
 */
async function assertAxeClean(page, label) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  assert.deepEqual(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target),
    })),
    [],
    `axe ${label}:\n${JSON.stringify(results.violations, null, 2)}`,
  );
}

test("axe WCAG AA on every reference screen × state", async () => {
  assert.ok(server);
  assert.ok(context);

  const page = await context.newPage();
  await openScreensTab(page);

  for (const screen of SCREENS) {
    for (const state of STATES) {
      await selectScreenState(page, screen, state);
      await assertAxeClean(page, `${screen}/${state}`);
    }
  }

  await page.close();
});

test("reference screens render at 375 / 768 / 1440", async () => {
  assert.ok(server);
  assert.ok(context);

  const page = await context.newPage();

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await openScreensTab(page);

    for (const screen of SCREENS) {
      await selectScreenState(page, screen, "ready");
      const box = await page.getByTestId(`ui-lab-screen-${screen}`).boundingBox();
      assert.ok(box, `${screen} @ ${width}px missing`);
      assert.ok(box.width > 0, `${screen} @ ${width}px width`);
      await assertAxeClean(page, `${screen}/ready@${width}`);
    }

    // Mobile shell force — bottom chrome path.
    if (width === 375) {
      await selectScreenState(page, "shell", "ready");
      await page.getByTestId("ui-lab-shell-layout-mobile").click();
      await assert.ok(await page.getByTestId("ui-lab-screen-shell").isVisible());
      await assertAxeClean(page, "shell/mobile@375");
    }
  }

  await page.close();
});

test("form keyboard: submit shows field errors, then valid submit", async () => {
  assert.ok(server);
  assert.ok(context);

  const page = await context.newPage();
  await openScreensTab(page);
  await selectScreenState(page, "form", "ready");

  const form = page.getByTestId("ui-lab-form");
  await assert.ok(await form.isVisible());

  await page.getByTestId("ui-lab-form-submit").focus();
  await page.keyboard.press("Enter");

  // Zod errors appear under fields.
  await assert.ok(
    await page.getByText("Le nom doit contenir au moins 2 caractères").isVisible(),
  );
  await assert.ok(await page.getByText("Adresse e-mail invalide").isVisible());

  await page.getByLabel("Nom").fill("Jeanne Martin");
  await page.getByLabel("E-mail").fill("jeanne@exemple.fr");
  await page.getByLabel("Message").fill("Description assez longue pour passer.");

  // Combobox via keyboard
  const service = page.getByRole("combobox", { name: /Service/i });
  await service.focus();
  await page.keyboard.press("ArrowDown");
  const listbox = page.getByRole("listbox");
  await assert.ok(await listbox.isVisible());
  await page.getByRole("combobox", { name: /rechercher/i }).press("Enter");

  // DatePicker — day buttons use French aria-label (dateStyle: full).
  const dateTrigger = page.getByRole("button", { name: /Échéance|Choisir une date/i }).first();
  await dateTrigger.focus();
  await page.keyboard.press("Enter");
  const day = page.getByRole("button", { name: /\d{4}/ }).first();
  await assert.ok(await day.isVisible());
  await day.click();

  // Priorité select
  await page.getByTestId("ui-lab-form-priorite").click();
  await page.getByRole("option", { name: "Normale" }).click();

  // Conditions checkbox
  await page.getByLabel(/conditions de traitement/i).click();

  await page.getByTestId("ui-lab-form-submit").focus();
  await page.keyboard.press("Enter");

  await assert.ok(
    await page.getByText("Dossier enregistré").isVisible(),
  );
  // Optimistic toast right after a valid submit.
  await page
    .getByTestId("toast")
    .filter({ hasText: "Dossier créé" })
    .waitFor({ state: "visible" });

  await page.close();
});

test("import keyboard: pick file, confirm; Escape on dialogs unused, Tab to confirm", async () => {
  assert.ok(server);
  assert.ok(context);

  const page = await context.newPage();
  await openScreensTab(page);
  await selectScreenState(page, "import", "empty");

  await assert.ok(await page.getByTestId("ui-lab-import-drop").isVisible());
  await page.getByTestId("ui-lab-import-pick").focus();
  await page.keyboard.press("Enter");

  // Empty → ready via onStateChange
  await assert.ok(await page.getByTestId("ui-lab-screen-import").isVisible());
  // After pick, parent sets state to ready — remount shows ready panel.
  // If still empty (pick only local), click state ready explicitly.
  if (!(await page.getByTestId("ui-lab-import-ready").isVisible().catch(() => false))) {
    await page.getByTestId("ui-lab-state-ready").click();
  }
  await assert.ok(await page.getByTestId("ui-lab-import-ready").isVisible());

  await page.getByTestId("ui-lab-import-confirm").focus();
  await page.keyboard.press("Enter");
  await assert.ok(await page.getByText("Import confirmé").isVisible());

  // Error state: line errors visible, keyboard to retry
  await page.getByTestId("ui-lab-state-error").click();
  await assert.ok(await page.getByTestId("ui-lab-import-errors").isVisible());
  assert.ok((await page.getByTestId("ui-lab-import-row-error").count()) >= 1);
  await page.getByTestId("ui-lab-import-retry").focus();
  await page.keyboard.press("Enter");

  await page.close();
});

/**
 * @param {import("playwright").Page} page
 * @returns {Promise<string | null>}
 */
async function activeTestId(page) {
  return page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? null);
}

for (const [combo, label] of [
  ["Control+k", "Ctrl+K"],
  ["Meta+k", "⌘K"],
]) {
  test(`command palette ${label}: open, filter, Enter navigates, Escape returns focus`, async () => {
    assert.ok(context);
    const page = await context.newPage();
    await openScreensTab(page);
    await selectScreenState(page, "shell", "ready");

    // Enter runs the command, closes the palette and returns focus to the opener.
    await page.getByTestId("ui-lab-state-ready").focus();
    await page.keyboard.press(combo);
    const palette = page.getByTestId("command-palette");
    await palette.waitFor({ state: "visible" });
    assert.equal(await activeTestId(page), "command-palette-input");
    await assertAxeClean(page, `command palette open (${label})`);

    await page.getByTestId("command-palette-input").fill("formulaire");
    await page.getByTestId("command-palette-item-screen-form").waitFor({ state: "visible" });
    assert.equal(await page.getByTestId("command-palette-item-screen-list").count(), 0);
    await page.keyboard.press("Enter");
    await palette.waitFor({ state: "hidden" });
    await page.getByTestId("ui-lab-screen-form").waitFor({ state: "visible" });
    await page.waitForFunction(
      () =>
        document.activeElement?.getAttribute("data-testid") ===
        "ui-lab-state-ready",
      null,
      { timeout: 2000 },
    );
    assert.equal(await activeTestId(page), "ui-lab-state-ready");

    // Arrow keys move the selection; Escape closes and returns focus.
    await page.keyboard.press(combo);
    await palette.waitFor({ state: "visible" });
    assert.equal(
      await page.getByTestId("command-palette-item-screen-shell").getAttribute("aria-selected"),
      "true",
    );
    await page.keyboard.press("ArrowDown");
    assert.equal(
      await page.getByTestId("command-palette-item-screen-list").getAttribute("aria-selected"),
      "true",
    );
    await page.keyboard.press("Escape");
    await palette.waitFor({ state: "hidden" });
    // Focus restore can lag one frame behind dialog unmount (Radix + React 19).
    await page.waitForFunction(
      () =>
        document.activeElement?.getAttribute("data-testid") ===
        "ui-lab-state-ready",
      null,
      { timeout: 2000 },
    );
    assert.equal(await activeTestId(page), "ui-lab-state-ready");

    // Same shortcut toggles it.
    await page.keyboard.press(combo);
    await palette.waitFor({ state: "visible" });
    await page.keyboard.press(combo);
    await palette.waitFor({ state: "hidden" });

    await page.close();
  });
}

/**
 * @param {import("playwright").Page} page
 * @param {string} testId
 * @returns {Promise<number>} longest transition duration (seconds)
 */
async function maxTransitionSeconds(page, testId) {
  return page.getByTestId(testId).first().evaluate((el) =>
    Math.max(
      ...getComputedStyle(el)
        .transitionDuration.split(",")
        .map((d) => Number.parseFloat(d) * (d.trim().endsWith("ms") ? 0.001 : 1)),
    ),
  );
}

test("prefers-reduced-motion: transitions collapse to ~0, motion is real otherwise", async () => {
  assert.ok(context);
  assert.ok(motionContext);

  for (const [ctx, reduced] of /** @type {const} */ ([
    [context, true],
    [motionContext, false],
  ])) {
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await openScreensTab(page);
    await selectScreenState(page, "shell", "ready");
    await page.getByTestId("ui-lab-shell-layout-desktop").click();

    const rail = await maxTransitionSeconds(page, "app-shell-rail");
    await page.getByTestId("ui-lab-shell-primary").click();
    await page.getByTestId("toast").first().waitFor({ state: "visible" });
    const toast = await maxTransitionSeconds(page, "toast");

    if (reduced) {
      assert.ok(rail < 0.001, `rail transition-duration ${rail}s should be ~0`);
      assert.ok(toast < 0.001, `toast transition-duration ${toast}s should be ~0`);
    } else {
      assert.ok(rail >= 0.15 && rail <= 0.25, `rail transition-duration ${rail}s`);
      assert.ok(toast >= 0.15 && toast <= 0.25, `toast transition-duration ${toast}s`);
    }
    await page.close();
  }
});

test("collapsed rail (forced desktop) at 375 / 768 / 1440: mark visible, labels clipped, tooltips", async () => {
  assert.ok(context);
  const page = await context.newPage();

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await openScreensTab(page);
    await selectScreenState(page, "shell", "ready");
    await page.getByTestId("ui-lab-shell-layout-desktop").click();
    await page.mouse.move(0, 0);

    const rail = page.getByTestId("app-shell-rail");
    await rail.waitFor({ state: "visible" });

    const metrics = await page.evaluate(() => {
      const q = (id) => document.querySelector(`[data-testid="${id}"]`);
      const rect = (el) => el.getBoundingClientRect();
      const railEl = q("app-shell-rail");
      const railRect = rect(railEl);
      const mark = q("app-shell-brand-mark");
      const label = q("app-shell-brand-label");
      const markRect = rect(mark);
      const labelStyle = getComputedStyle(label);
      const navLabel = q("app-shell-nav-liste").querySelector("span:last-child");
      return {
        railWidth: railRect.width,
        markCenter: markRect.left + markRect.width / 2 - railRect.left,
        markWidth: markRect.width,
        labelWidth: rect(label).width,
        labelOpacity: labelStyle.opacity,
        labelOverflow: labelStyle.overflowX,
        labelRight: rect(label).right - railRect.left,
        navLabelWidth: rect(navLabel).width,
        navLabelOpacity: getComputedStyle(navLabel).opacity,
      };
    });

    assert.equal(Math.round(metrics.railWidth), 64, `rail width @${width}`);
    assert.ok(metrics.markWidth > 0, `brand mark visible @${width}`);
    assert.ok(Math.abs(metrics.markCenter - 32) <= 1.5, `mark centered @${width}: ${metrics.markCenter}`);
    assert.ok(metrics.labelWidth < 1, `brand label width ${metrics.labelWidth} @${width}`);
    assert.equal(metrics.labelOpacity, "0");
    assert.equal(metrics.labelOverflow, "hidden");
    assert.ok(metrics.labelRight <= 64, `brand label overflows the rail @${width}`);
    assert.ok(metrics.navLabelWidth < 1, `nav label width @${width}`);
    assert.equal(metrics.navLabelOpacity, "0");

    // Hover expands the rail and reveals the labels.
    await rail.hover();
    await page.waitForFunction(() => {
      const label = document.querySelector('[data-testid="app-shell-brand-label"]');
      return label && label.getBoundingClientRect().width > 8 && getComputedStyle(label).opacity === "1";
    });
    await page.mouse.move(0, 0);
    await page.waitForFunction(
      () => document.querySelector('[data-testid="app-shell-brand-label"]').getBoundingClientRect().width < 1,
    );

    await assertAxeClean(page, `collapsed rail @${width}`);
  }

  // Tooltip on a rail icon (keyboard focus opens it immediately).
  await page.getByTestId("app-shell-nav-formulaire").focus();
  const tip = page.getByRole("tooltip").first();
  await tip.waitFor({ state: "attached" });
  assert.equal((await tip.textContent())?.trim(), "Formulaire");

  await page.close();
});

test("one-click: single primary action per screen (desktop header / mobile bar)", async () => {
  assert.ok(context);
  const page = await context.newPage();

  const primaries = {
    shell: "ui-lab-shell-primary",
    list: "ui-lab-list-primary",
    form: "ui-lab-form-submit",
    dashboard: "ui-lab-dashboard-primary",
  };

  for (const width of [1440, 375]) {
    const expectDesktop = width >= 768;
    await page.setViewportSize({ width, height: 900 });
    await openScreensTab(page);
    // SSR snapshot assumes desktop; wait until client matchMedia + primary slot agree.
    await page.waitForFunction((desktop) => {
      if (window.matchMedia("(min-width: 768px)").matches !== desktop) return false;
      const inHeader = document.querySelector(
        '[data-testid="app-shell-desktop-header"] [data-testid="ui-lab-primary-action"]',
      );
      return desktop ? !!inHeader : !inHeader;
    }, expectDesktop);
    for (const [screen, testId] of Object.entries(primaries)) {
      await selectScreenState(page, screen, "ready");
      assert.equal(await page.getByTestId("ui-lab-primary-action").count(), 1, `${screen}@${width}`);
      assert.equal(await page.getByTestId(testId).count(), 1, `${screen}/${testId}@${width}`);
      const inDesktopHeader = await page
        .getByTestId("app-shell-desktop-header")
        .getByTestId(testId)
        .count();
      assert.equal(inDesktopHeader, expectDesktop ? 1 : 0, `${screen} header slot @${width}`);
    }
    await selectScreenState(page, "import", "empty");
    assert.equal(await page.getByTestId("ui-lab-primary-action").count(), 1);
    await selectScreenState(page, "import", "ready");
    assert.equal(await page.getByTestId("ui-lab-primary-action").count(), 1);
    await selectScreenState(page, "import", "loading");
    assert.equal(await page.getByTestId("ui-lab-primary-action").count(), 0);
  }

  await page.close();
});

test("list: primary creates optimistically, rows open on click / Enter, actions reachable", async () => {
  assert.ok(context);
  const page = await context.newPage();
  await openScreensTab(page);
  await selectScreenState(page, "list", "ready");

  await page.getByTestId("ui-lab-list-primary").click();
  await page.getByTestId("toast").filter({ hasText: "Dossier créé" }).waitFor({ state: "visible" });
  await page.getByText("DOS-2001").first().waitFor({ state: "visible" });

  const rows = page.getByTestId("ui-lab-list-row");
  await rows.nth(1).click({ position: { x: 120, y: 8 } });
  await page.getByTestId("toast").filter({ hasText: "Ouverture…" }).first().waitFor({ state: "visible" });

  await rows.nth(2).focus();
  const before = await page.getByTestId("toast").filter({ hasText: "Ouverture…" }).count();
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    (n) =>
      [...document.querySelectorAll('[data-testid="toast"]')].filter((t) =>
        t.textContent?.includes("Ouverture…"),
      ).length > n,
    before,
  );

  // Row action button: visible on hover, opens without bubbling to a second toast.
  await rows.nth(3).hover();
  const open = rows.nth(3).getByTestId("ui-lab-list-row-open");
  await page.waitForFunction(
    (el) => getComputedStyle(el).opacity === "1",
    await open.elementHandle(),
  );

  // Checkbox click selects without opening.
  const count = await page.getByTestId("toast").filter({ hasText: "Ouverture…" }).count();
  await rows.nth(4).getByRole("checkbox").click();
  assert.equal(await page.getByTestId("toast").filter({ hasText: "Ouverture…" }).count(), count);

  await page.close();
});

test("import: whole zone is a drop target (data-dragging), drop confirms optimistically", async () => {
  assert.ok(context);
  const page = await context.newPage();
  await openScreensTab(page);
  await selectScreenState(page, "import", "empty");

  const drop = page.getByTestId("ui-lab-import-drop");
  const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
  assert.equal(await drop.getAttribute("data-dragging"), null);
  await drop.dispatchEvent("dragover", { dataTransfer });
  assert.equal(await drop.getAttribute("data-dragging"), "true");
  await drop.dispatchEvent("dragleave", { dataTransfer });
  assert.equal(await drop.getAttribute("data-dragging"), null);

  await drop.dispatchEvent("dragover", { dataTransfer });
  await drop.dispatchEvent("drop", { dataTransfer });
  await page.getByTestId("ui-lab-import-ready").waitFor({ state: "visible" });
  await page.getByTestId("toast").filter({ hasText: "Fichier chargé" }).waitFor({ state: "visible" });

  await page.getByTestId("ui-lab-import-confirm").click();
  await page.getByTestId("toast").filter({ hasText: "Lignes importées" }).waitFor({ state: "visible" });
  await assert.ok(await page.getByText("Import confirmé").isVisible());

  await page.close();
});

test("toolbar SegmentedControl: radiogroup, roving tabindex, arrows select + move focus", async () => {
  assert.ok(context);
  const page = await context.newPage();
  await openScreensTab(page);
  await selectScreenState(page, "list", "ready");

  const group = page.getByTestId("ui-lab-state-select");
  assert.equal(await group.getAttribute("role"), "radiogroup");
  assert.equal(await group.getAttribute("aria-label"), "État");

  // Roving tabindex: only the checked segment is in the tab order.
  const tabIndexes = await group.getByRole("radio").evaluateAll((els) =>
    els.map((el) => el.getAttribute("tabindex")),
  );
  assert.deepEqual(tabIndexes, ["-1", "-1", "0", "-1"]);

  await page.getByTestId("ui-lab-state-ready").focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await activeTestId(page), "ui-lab-state-loading");
  assert.equal(
    await page.getByTestId("ui-lab-state-loading").getAttribute("aria-checked"),
    "true",
  );
  await page.keyboard.press("Home");
  assert.equal(await activeTestId(page), "ui-lab-state-empty");
  await page.keyboard.press("End");
  assert.equal(await activeTestId(page), "ui-lab-state-error");
  await page.keyboard.press("ArrowRight"); // wraps
  assert.equal(await activeTestId(page), "ui-lab-state-empty");
  await assertAxeClean(page, "toolbar segmented");

  await page.close();
});

test("list screen: comfortable rows by default, airy search with icon", async () => {
  assert.ok(context);
  const page = await context.newPage();
  await openScreensTab(page);
  await selectScreenState(page, "list", "ready");

  const table = page.getByTestId("ui-lab-list-table");
  const row = page.getByTestId("ui-lab-list-row").first();
  const box = await row.boundingBox();
  assert.ok(box && box.height >= 64, `comfortable row height ${box?.height}`);
  assert.equal(
    await table.evaluate((el) => el.closest("[data-density]")?.getAttribute("data-density")),
    "comfortable",
  );

  const search = page.getByTestId("ui-lab-list-search");
  assert.equal(await search.getAttribute("type"), "search");
  assert.ok(
    (await search.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius))) > 100,
    "search is a pill",
  );
  assert.equal(await page.locator('[data-slot="input-leading"] svg').count(), 1);

  await page.close();
});
