import { test, expect } from "@playwright/test";
import { signIn } from "./helpers";

test("mobile shows bottom navigation; desktop shows sidebar", async ({ page }, info) => {
  await signIn(page, "member");
  await page.goto("/app");
  const nav = page.getByRole("navigation", { name: /primary|app/i });
  if (info.project.name === "mobile") {
    await expect(page.locator("nav").filter({ hasText: "Today" }).filter({ hasText: "Profile" }).last()).toBeVisible();
  } else {
    await expect(nav.first()).toBeVisible();
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
