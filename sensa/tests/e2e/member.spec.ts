import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { signIn } from "./helpers";

test("register, skip onboarding and land on Today", async ({ page }, info) => {
  const email = `e2e-${info.project.name}-${Date.now()}@example.test`;
  await page.goto("/register");
  await page.getByLabel("What should we call you?").fill("Robin");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("a-long-password-123");
  await page.getByLabel("I am 18 or over.").check();
  await page.getByRole("checkbox", { name: /I accept the/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByRole("button", { name: /Skip setup/ }).click();
  await expect(page.getByRole("heading", { name: "Welcome back. What feels right for you today?" })).toBeVisible();
  await expect(page.getByRole("link", { name: "I would like something gentle today" })).toBeVisible();
});

test("member opens a lesson, saves it and finds it in Saved", async ({ page }) => {
  await signIn(page, "member");
  await page.goto("/app/lesson/pelvic-floor-function");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Instructor", { exact: true }).first()).toBeVisible();
  const save = page.getByRole("button", { name: /Save to my library|Saved/ });
  if ((await save.getAttribute("aria-pressed")) !== "true") await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(500);
  await page.goto("/app/saved");
  await expect(page.getByRole("main").getByText(/pelvic floor/i).first()).toBeVisible();
});

test("member Today and journey are accessible", async ({ page }) => {
  await signIn(page, "member");
  for (const path of ["/app", "/app/journey", "/app/explore", "/app/progress", "/app/profile/privacy"]) {
    await page.goto(path);
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${path} ${v.id}`)).toEqual([]);
  }
});

test("free user sees premium lessons locked (entitlement checked server-side)", async ({ page }) => {
  await signIn(page, "free");
  await page.goto("/app/lesson/breath-and-pelvic-floor");
  await expect(page.getByRole("heading", { name: "Part of Premium membership" })).toBeVisible();
  await expect(page.getByText("Transcript", { exact: true })).toHaveCount(0);
});

test("partner account is limited to the Partner Academy", async ({ page }) => {
  await signIn(page, "partner");
  await page.goto("/app");
  await expect(page).toHaveURL(/\/partner/);
  await page.goto("/app/lesson/pelvic-floor-anatomy");
  await expect(page).toHaveURL(/\/partner$/);
  const res = await page.goto("/partner/lesson/pelvic-floor-anatomy");
  expect(res?.status()).toBe(404);
  await page.goto("/app/saved");
  await expect(page).toHaveURL(/\/partner$/);
});
