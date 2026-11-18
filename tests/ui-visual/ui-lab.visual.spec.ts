/**
 * /ui-lab visual baselines (Lot 9 UI — étape 4).
 *
 * - Components tab (`ui-lab-components`) × 375 / 768 / 1440
 * - Reference screens (`ui-lab-screen-<id>`) × states × 375 / 768 / 1440
 *
 * Baselines live in tests/ui-visual/__screenshots__/ (committed from Linux CI).
 * Refresh via workflow « UI visual baselines » (workflow_dispatch) — never on PR CI.
 * See docs/design/visual-baselines.md.
 */
import { expect, test, type Page } from "@playwright/test";

const WIDTHS = [375, 768, 1440] as const;
const SCREENS = ["shell", "list", "form", "import", "dashboard"] as const;
const STATES = ["empty", "loading", "ready", "error"] as const;
const VIEWPORT_HEIGHT = 900;

async function openUiLab(page: Page) {
  await page.goto("/ui-lab", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Laboratoire UI" }).waitFor({ state: "visible" });
  await page.evaluate(() => document.fonts.ready);
}

/** Toolbar uses SegmentedControl (role=radio, aria-checked). Click only when needed. */
async function pressToggle(page: Page, testId: string) {
  const btn = page.getByTestId(testId);
  await btn.waitFor({ state: "visible" });
  if ((await btn.getAttribute("aria-checked")) === "true") return;
  await btn.click();
  await expect(btn).toHaveAttribute("aria-checked", "true", { timeout: 15_000 });
}

async function selectScreenState(page: Page, screen: string, state: string) {
  await pressToggle(page, `ui-lab-screen-option-${screen}`);
  await pressToggle(page, `ui-lab-state-${state}`);
  await expect(page.getByTestId(`ui-lab-screen-${screen}`)).toBeVisible();
  // Same primary-paint wait as axe suites — avoid mid-transition captures.
  await page.waitForFunction((id) => {
    const el = document.querySelector(`[data-testid="ui-lab-state-${id}"]`);
    if (!el || el.getAttribute("aria-checked") !== "true") return false;
    const bg = getComputedStyle(el).backgroundColor;
    return !/^rgba?\(255/.test(bg) && !/oklab\(0\.9/.test(bg) && bg !== "transparent";
  }, state);
  // Keep the pointer off the UI so no hover style leaks into the capture.
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
}

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: VIEWPORT_HEIGHT } });

    test(`components — ${width}`, async ({ page }) => {
      await openUiLab(page);
      const panel = page.getByTestId("ui-lab-components");
      await expect(panel).toBeVisible();
      await expect(panel).toHaveScreenshot(`ui-lab-components-${width}.png`);
    });

    for (const screen of SCREENS) {
      for (const state of STATES) {
        test(`screen ${screen} / ${state} — ${width}`, async ({ page }) => {
          await openUiLab(page);
          // Controlled tab via test hook — Radix pointer clicks flake under next-dev in CI.
          await page.evaluate(() => {
            window.__uiLabSetTab?.("screens");
          });
          await expect(page.getByTestId("ui-lab-tab-screens")).toHaveAttribute(
            "data-state",
            "active",
            { timeout: 15_000 },
          );
          await expect(page.getByTestId("ui-lab-screens")).toBeVisible({
            timeout: 15_000,
          });
          await selectScreenState(page, screen, state);
          await expect(page.getByTestId(`ui-lab-screen-${screen}`)).toHaveScreenshot(
            `ui-lab-${screen}-${state}-${width}.png`,
          );
        });
      }
    }
  });
}
