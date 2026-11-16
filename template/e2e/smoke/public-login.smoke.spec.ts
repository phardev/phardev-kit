import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("login public @smoke", () => {
  test("affiche la page de connexion", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
  });

  test("axe WCAG AA sur /login", async ({ page }) => {
    await page.goto("/login");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
