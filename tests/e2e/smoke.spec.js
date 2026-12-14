import { test, expect } from "@playwright/test";
import { seedSession } from "./session.js";

const routes = [
  "/",
  "/get-app",
  "/about",
  "/help",
  "/contact",
  "/privacy",
  "/terms",
  "/trust",
  "/app",
  "/app/onboarding",
  "/app/trips",
  "/app/trips/trip-bengaluru-goa",
  "/app/trips/trip-bengaluru-goa/ideas",
  "/app/trips/trip-bengaluru-goa/itinerary",
  "/app/trips/trip-bengaluru-goa/bookings",
  "/app/trips/trip-bengaluru-goa/media",
  "/app/trips/trip-bengaluru-goa/preferences",
  "/app/trips/trip-bengaluru-goa/calendar",
  "/app/chats",
  "/app/chats/new",
  "/app/plan",
  "/app/saved",
  "/app/inspiration",
  "/app/inspiration/goa-slow-coast",
  "/app/agents",
  "/app/updates",
  "/app/settings/profile",
  "/app/settings/preferences",
  "/app/settings/assistant",
  "/app/settings/personalization",
  "/app/settings/account",
  "/app/settings/notifications",
  "/app/settings/data",
];

test("mobile navigation opens the correct sections and preserves the planner return path", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "From places to plans.",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  const header = page.getByRole("banner");
  const menu = header.getByRole("navigation");
  await expect(menu).toBeHidden();
  await header.getByRole("button", { name: "Open menu" }).click();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(header.getByRole("button", { name: "Open menu" })).toBeFocused();
  await header.getByRole("button", { name: "Open menu" }).click();
  await menu.getByRole("link", { name: "Destinations" }).click();
  await expect(page).toHaveURL(/#explore$/);
  await expect(page.locator("#explore")).toBeFocused();
  await expect(menu).toBeHidden();
  await header.getByRole("link", { name: "Plan a trip" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Fplan$/);
});

test("desktop navigation links to planning, sign-in, and the homepage", async ({
  page,
  baseURL,
}) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  const home = header.getByRole("link", { name: "TripPilot home" });
  await expect(home.locator("img")).toHaveAttribute("src", "/icon.svg");
  await expect
    .poll(() => home.locator("img").evaluate((image) => image.naturalWidth))
    .toBeGreaterThan(0);
  await header.getByRole("link", { name: "How it works" }).click();
  await expect(page).toHaveURL(/#stories$/);
  await home.click();
  await expect(page).toHaveURL("/");
  await header.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/login");

  await seedSession(page, {
    id: "acct-nav",
    name: "Nav tester",
    email: "nav@demo.test",
    baseURL,
  });
  await page.goto("/");
  await header.getByRole("link", { name: "Plan a trip" }).click();
  await expect(
    page.getByRole("heading", { name: "Plan a trip" }),
  ).toBeVisible();
  await expect(page).toHaveURL("/app/plan");
});

test("planning cards keep their sticky stack and each uses a different illustration", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#stories");
  const cards = page.locator("#stories article");
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toHaveCSS("position", "sticky");
  await expect(cards.first()).toHaveCSS("opacity", "1");
  await cards.first().getByRole("tab", { name: "Plans" }).click();
  const plan = cards.nth(1);
  await expect(plan.getByRole("tab", { name: "Plans" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(plan.getByText("Your daily itinerary")).toBeInViewport();
  const illustrations = cards.locator(".landing-story-drawing");
  expect(
    await illustrations.evaluateAll(
      (drawings) => new Set(drawings.map((drawing) => drawing.innerHTML)).size,
    ),
  ).toBe(3);
  await expect(cards.locator(".landing-story-art img")).toHaveCount(0);
});

test("startup shows the TripPilot loader and respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  let resumeStartup;
  const startupReady = new Promise((resolve) => {
    resumeStartup = resolve;
  });
  await page.route("**/main.jsx", async (route) => {
    await startupReady;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  try {
    await expect(
      page.getByRole("status").getByText("Getting TripPilot ready…"),
    ).toBeVisible();
    await expect(page.locator(".trip-loader__orbit")).toHaveCSS(
      "animation-name",
      "none",
    );
  } finally {
    resumeStartup();
  }
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Getting TripPilot ready…")).toHaveCount(0);
});

test("the planner loader keeps workspace navigation visible", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-loading",
    name: "Loading tester",
    email: "loading@demo.test",
    baseURL,
  });
  let resumePlanner;
  const plannerReady = new Promise((resolve) => {
    resumePlanner = resolve;
  });
  await page.route("**/components/plan/plan-page.jsx", async (route) => {
    await plannerReady;
    await route.continue();
  });
  await page.goto("/app/plan", { waitUntil: "commit" });
  try {
    await expect(
      page.getByRole("status").getByText("Loading your page…"),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Workspace" }),
    ).toBeVisible();
  } finally {
    resumePlanner();
  }
  await expect(
    page.getByRole("heading", { name: "Plan a trip" }),
  ).toBeVisible();
  await expect(page.getByText("Loading your page…")).toHaveCount(0);
});

test("mock run demo streams a scenario and shows its result", async ({
  page,
}) => {
  await page.goto("/dev/run");
  await page.getByLabel("Demo scenarios").selectOption("happy");

  await expect(
    page.getByLabel("Building and reviewing the itinerary: Done"),
  ).toBeVisible({
    timeout: 30000,
  });
  const result = page.getByLabel("Trip result");
  await expect(result).toBeVisible();
  await expect(result.getByText("₹14,100").first()).toBeVisible();
  await expect(page.getByText(/no issues found/i)).toBeVisible();
});

test("a guide opens the planner setup in the hosted preview", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-guide",
    name: "Guide tester",
    email: "guide@demo.test",
    baseURL,
  });
  await page.goto("/app/inspiration/goa-slow-coast");
  await page.getByRole("link", { name: "Plan a trip here" }).click();
  await expect(
    page.getByRole("heading", { name: "Plan a trip" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Live setup instructions" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open sample execution" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Plan this trip" }),
  ).toHaveCount(0);
});

test("a places watch takes a city name, not map coordinates", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-watch",
    name: "Watch tester",
    email: "watch@demo.test",
    baseURL,
  });
  await page.goto("/app/agents");
  await page.getByRole("combobox", { name: "Type" }).selectOption("new-places");
  await page.getByLabel("Name (optional)").fill("");
  await page.getByLabel("City", { exact: true }).fill("Goa");
  await expect(page.getByLabel("Latitude")).toHaveCount(0);
  await page.getByRole("button", { name: "Create watch" }).click();
  await expect(
    page.getByText("New places · Goa", { exact: true }),
  ).toBeVisible();
});

test.describe("route smoke", () => {
  for (const route of routes) {
    test(`loads ${route}`, async ({ page }) => {
      const errors = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      page.on("pageerror", (err) => errors.push(err.message));
      if (route.startsWith("/app")) {
        await seedSession(page, {
          id: "acct-smoke",
          name: "Smoke tester",
          email: "smoke@demo.test",
          baseURL: test.info().project.use.baseURL,
        });
      }
      const response = await page.goto(route, { waitUntil: "networkidle" });
      expect(response?.status()).toBeLessThan(400);
      expect(new URL(page.url()).pathname).toBe(route);
      await expect(page.locator("body")).not.toBeEmpty();
      expect(errors).toEqual([]);
    });
  }

  test("redirects a private app route to login with its return path", async ({
    page,
  }) => {
    await page.goto("/app/trips/trip-bengaluru-goa", {
      waitUntil: "networkidle",
    });
    expect(new URL(page.url()).pathname).toBe("/login");
    expect(new URL(page.url()).searchParams.get("next")).toBe(
      "/app/trips/trip-bengaluru-goa",
    );
  });
});

test("workspace search opens the sample planner and settings remain saved", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-settings-e2e",
    name: "Settings tester",
    email: "settings@demo.test",
    baseURL,
  });
  await page.goto("/app/settings/profile");
  await page.getByLabel("Home city").fill("Kochi");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status")).toHaveText("Profile saved.");
  await page.getByRole("button", { name: "Search TripPilot" }).click();
  const dialog = page.getByRole("dialog", { name: "Search TripPilot" });
  const search = dialog.getByRole("searchbox");
  await expect(search).toBeFocused();
  await search.fill("plan a trip");
  await search.press("Enter");
  await expect(page).toHaveURL("/app/plan");
  await expect(
    page.getByRole("link", { name: "Live setup instructions" }),
  ).toBeVisible();
  await page.goto("/app/settings/profile");
  await expect(page.getByLabel("Home city")).toHaveValue("Kochi");
});

test("booking details reopen and saved bookings can be edited and deleted", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-booking-e2e",
    name: "Booking tester",
    email: "booking@demo.test",
    baseURL,
  });
  await page.goto("/app/trips/trip-bengaluru-goa/bookings");
  await page.getByRole("button", { name: "Add booking" }).click();
  const form = page.getByRole("dialog", { name: "Add booking" });
  await form.getByLabel("Provider / title").fill("Harbour Hotel");
  await form.getByLabel("Amount").fill("1500.25");
  await form.getByRole("button", { name: "Save booking" }).click();
  const record = page.locator("article").filter({ hasText: "Harbour Hotel" });
  const details = record.getByRole("button", { name: "Details" });
  const drawer = page.getByRole("dialog", { name: "Harbour Hotel" });
  await page.setViewportSize({ width: 375, height: 850 });
  await expect(record).toBeVisible();
  await details.scrollIntoViewIfNeeded();
  await expect(details).toBeInViewport();
  expect(
    await record.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
  await details.click();
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await details.click();
  await drawer.getByRole("button", { name: "Edit" }).click();
  const edit = page.getByRole("dialog", { name: "Edit booking" });
  await edit.getByLabel("Provider / title").fill("Harbour Hotel updated");
  await edit.getByRole("button", { name: "Save booking" }).click();
  await expect(record.getByRole("heading")).toHaveText("Harbour Hotel updated");
  await details.click();
  await page
    .getByRole("dialog", { name: "Harbour Hotel updated" })
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(record).toHaveCount(0);
});

test("a saved collection opens as a read-only page", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-collection-e2e",
    name: "Collection tester",
    email: "collection@demo.test",
    baseURL,
  });
  await page.goto("/app/saved");
  await page
    .getByRole("textbox", { name: "New collection name" })
    .fill("Kochi weekend");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByRole("button", { name: "Share Kochi weekend" }).click();
  const link = page.getByRole("link", { name: "Open collection link" });
  await expect(link).toHaveAttribute("href", /\/share\/collections\//);
  const popup = page.waitForEvent("popup");
  await link.click();
  const shared = await popup;
  await expect(
    shared.getByRole("heading", { name: "Kochi weekend" }),
  ).toBeVisible();
});

test("contact page links to help at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact");
  await expect(
    page.getByRole("heading", { name: "How can we help?" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByRole("link", { name: /Planning and bookings/ }).click();
  await expect(page).toHaveURL("/help");
  await expect(
    page.getByRole("heading", { name: "Help center" }),
  ).toBeVisible();
});
