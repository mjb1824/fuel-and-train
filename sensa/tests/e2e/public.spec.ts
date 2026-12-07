import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pages = ["/", "/about", "/how-it-works", "/programs", "/learn", "/learn/vulvodynia", "/experts", "/pricing", "/research", "/journal", "/faq", "/for-professionals", "/partner-resources", "/contact", "/legal/privacy", "/legal/medical-disclaimer", "/signin", "/register"];

test.describe("public site", () => {
  for (const path of pages) {
    test(`${path} renders with one h1 and no serious accessibility violations`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("main#main")).toHaveCount(1);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      const serious = axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test("demo mode is visibly labelled", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/demo/i).first()).toBeVisible();
  });

  test("checkout is honest when Stripe is not configured", async ({ page }) => {
    await page.goto("/pricing");
    await expect(page.getByText(/€129/).first()).toBeVisible();
    await expect(page.getByText(/not (yet )?(configured|available)/i).first()).toBeVisible();
  });

  test("private areas are not reachable signed out", async ({ page }) => {
    await page.goto("/app");
    await expect(page).toHaveURL(/\/signin/);
    const admin = await page.goto("/admin");
    expect([200, 404]).toContain(admin?.status());
    await expect(page.getByRole("heading", { name: /admin|overview/i })).toHaveCount(0);
  });

  test("robots blocks private areas and sitemap excludes them", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/Disallow: \/(app)?\n/); // demo mode disallows everything
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).not.toMatch(/\/app\/|\/admin|\/expert\//);
  });
});
