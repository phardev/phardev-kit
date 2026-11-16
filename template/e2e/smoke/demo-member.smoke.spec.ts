import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("démo membre @smoke", () => {
  test.use({ storageState: "e2e/.auth/member.json" });

  test("accède à /demo avec session API", async ({ page }) => {
    await page.goto("/demo");
    await expect(page.getByRole("heading", { name: "Démo" })).toBeVisible();
    await expect(page.getByTestId("demo-result")).toBeVisible();
  });

  test("axe WCAG AA sur /demo", async ({ page }) => {
    await page.goto("/demo");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
