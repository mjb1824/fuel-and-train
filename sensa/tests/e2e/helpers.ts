import { expect, type Page } from "@playwright/test";

export const PASSWORD = "demo-password-2026";

export async function signIn(page: Page, who: string, next = "") {
  await page.goto(`/signin${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  await page.locator("#email").fill(`${who}@demo.sensa.test`);
  await page.locator("#password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/signin/);
}
