import { test, expect } from "@playwright/test";

const WIDTHS = [375, 768, 1440] as const;

test.describe("captures responsive @smoke", () => {
  for (const width of WIDTHS) {
    test(`login ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/login");
      await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
      await page.screenshot({
        path: `e2e/artifacts/login-${width}.png`,
        fullPage: true,
      });
    });
  }
});
