import { test, expect } from "@playwright/test";

/**
 * Captures de référence (Lot 7). Tag @visual — job CI dédié.
 * Baselines absentes → le job visual sort 0 avec message (bootstrap).
 */
const WIDTHS = [375, 768, 1440] as const;

test.describe("captures de référence @visual", () => {
  for (const width of WIDTHS) {
    test(`login ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/login");
      await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
      await expect(page).toHaveScreenshot(`login-${width}.png`, {
        fullPage: true,
        maxDiffPixelRatio: 0.02,
        threshold: 0.15,
      });
    });
  }
});
