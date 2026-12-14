import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("axe home", async ({ page }) => {
  await page.goto("/app");
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === "critical");
  expect(serious).toEqual([]);
});

test("axe trip workspace", async ({ page }) => {
  await page.goto("/app/trips/trip-bengaluru-goa");
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === "critical");
  expect(serious).toEqual([]);
});
