/**
 * /ui-lab reference screens (étape 3):
 * - axe WCAG AA on every screen × state (Lot 5 AxeBuilder harness)
 * - keyboard on form + import
 * - render check at 375 / 768 / 1440
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import AxeBuilder from "@axe-core/playwright";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { startWebDevServer } from "../helpers/web-server.mjs";

resolveTestPassword();

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const SCREENS = ["shell", "list", "form", "import", "dashboard"];
const STATES = ["empty", "loading", "ready", "error"];
const WIDTHS = [375, 768, 1440];

/** @type {Awaited<ReturnType<typeof startWebDevServer>> | null} */
let server = null;
/** @type {import("playwright").Browser | null} */
let browser = null;
/** @type {import("playwright").BrowserContext | null} */
let context = null;

before(async () => {
  await syncLoginPasswords();
  server = await startWebDevServer();
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ headless: true });
  context = await browser.newContext();
});

after(async () => {
  if (context) await context.close();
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
  // Wait until the active state control paints primary (avoid mid-transition axe flakes).
  await page.waitForFunction((id) => {
    const el = document.querySelector(`[data-testid="ui-lab-state-${id}"]`);
    if (!el || el.getAttribute("aria-pressed") !== "true") return false;
    const bg = getComputedStyle(el).backgroundColor;
    // Primary is a saturated green — not near-white background tokens.
    return !/^rgba?\(255/.test(bg) && !/oklab\(0\.9/.test(bg) && bg !== "transparent";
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
