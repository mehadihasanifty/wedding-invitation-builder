import { expect, test } from "@playwright/test";

test("marketing landing page is usable on the configured viewport", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: /every great day begins/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /explore invitation styles/i }).first()).toBeVisible();
  if (test.info().project.name === "mobile-edge") {
    await page.getByText("Menu", { exact: true }).click();
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "FAQ" })).toBeVisible();
  } else {
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  }
});

test("keyboard users can reach the primary landing page action", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toBeVisible();
  await expect(page.locator(":focus")).toHaveAttribute("href", "/");
});
