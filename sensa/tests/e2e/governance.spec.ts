import { test, expect } from "@playwright/test";
import { signIn } from "./helpers";

test.describe.configure({ mode: "serial" });

test("reviewer approves assigned content; editor publishes it; members then see it", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Mutates shared demo data; run once.");
  await signIn(page, "reviewer", "/expert");
  await page.goto("/expert");
  const link = page.getByRole("link", { name: "Pelvic floor function" });
  await link.click();
  await page.waitForURL(/\/expert\/content\/[0-9a-f-]{36}$/);
  const url = page.url();
  await expect(page.getByRole("button", { name: /Publish/ })).toHaveCount(0); // reviewers cannot publish
  await page.getByLabel("Approve this version").check();
  await page.getByLabel(/within my professional scope/).check();
  await page.getByRole("button", { name: "Record review" }).click();
  await expect(page.getByText(/recorded|approved/i).first()).toBeVisible();

  await page.context().clearCookies();
  const editor = page;
  await signIn(editor, "editor", "/admin");
  await editor.goto(url.replace("/expert/", "/admin/"));
  await expect(editor.getByText("Approve this version")).toHaveCount(0); // editors cannot clinically approve
  await editor.getByRole("button", { name: /Publish v\d+/ }).click();
  await expect(editor.getByText("Live: v1").or(editor.getByText(/^Published$/)).first()).toBeVisible();
  await editor.context().clearCookies();
  await signIn(editor, "member");
  const res = await editor.goto("/app/lesson/pelvic-floor-function");
  expect(res?.status()).toBe(200);
  await expect(editor.getByText("Unreviewed preview")).toHaveCount(0);
});

test("editor cannot publish clinical content that has not been approved", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop");
  await signIn(page, "editor", "/admin");
  await page.goto("/admin/content?status=in_review");
  await page.getByRole("link", { name: "What is vulvodynia?" }).first().click();
  await expect(page.getByRole("button", { name: /Publish v\d+/ })).toHaveCount(0);
});

test("support staff cannot open content or role management", async ({ page }) => {
  await signIn(page, "support", "/admin");
  expect((await page.goto("/admin/content"))?.status()).toBe(404);
  expect((await page.goto("/admin/flags"))?.status()).toBe(404);
});
