import { expect, test } from "@playwright/test";

const staticPages = [
  { path: "/about", heading: "An invitation that feels like you." },
  { path: "/features", heading: "The details, beautifully together." },
  { path: "/faq", heading: "Frequently asked questions" },
  { path: "/contact", heading: "Contact support" },
  { path: "/help", heading: "How can we help?" },
  { path: "/privacy", heading: "Privacy policy" },
  { path: "/terms", heading: "Terms of service" },
];

for (const pageRoute of staticPages) {
  test(`${pageRoute.path} renders its page and shared support navigation`, async ({ page }) => {
    const response = await page.goto(pageRoute.path, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: pageRoute.heading })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Legal and support" }).getByRole("link", { name: "Privacy" })).toBeVisible();
  });
}

test("private dashboard sends anonymous visitors to sign in", async ({ page }) => {
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/login\?/);
  await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
});
