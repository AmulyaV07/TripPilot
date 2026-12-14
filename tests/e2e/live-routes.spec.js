// Smoke tests every route against the live API, with no mock data source.
import { expect, test } from "@playwright/test";
import { seedSession } from "./session.js";

const trip = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-04-01",
  returnDate: "2027-04-04",
  travelers: 1,
  budget: 40000,
};

const publicRoutes = [
  "/",
  "/get-app",
  "/about",
  "/help",
  "/contact",
  "/privacy",
  "/terms",
  "/trust",
];

test("every route loads against the live API", async ({ page, baseURL }) => {
  test.setTimeout(180000);

  // The page context keeps the visitor cookie the API sets here.
  const created = await page.request.post("/api/trips", { data: trip });
  expect(created.ok()).toBeTruthy();
  const { runId } = await created.json();

  let status = "running";
  for (let attempt = 0; attempt < 240; attempt += 1) {
    const response = await page.request.get(`/api/trips/${runId}`);
    status = (await response.json()).status;
    if (status !== "running") break;
    await page.waitForTimeout(250);
  }
  expect(status).toBe("complete");

  const guides = await (await page.request.get("/api/guides")).json();
  const slug = guides[0]?.slug;
  const published = guides.find((guide) => guide.status === "published")?.slug;

  await seedSession(page, {
    id: "acct-live",
    name: "Live tester",
    email: "live@demo.test",
    baseURL,
  });

  const routes = [
    ...publicRoutes,
    "/app",
    "/app/onboarding",
    "/app/trips",
    `/app/trips/${runId}`,
    `/app/trips/${runId}/ideas`,
    `/app/trips/${runId}/itinerary`,
    `/app/trips/${runId}/bookings`,
    `/app/trips/${runId}/media`,
    `/app/trips/${runId}/preferences`,
    `/app/trips/${runId}/calendar`,
    "/app/plan",
    "/app/explore",
    "/app/dining",
    "/app/weather",
    "/app/stays",
    "/app/chats",
    "/app/chats/new",
    `/app/chats/${runId}`,
    "/app/saved",
    "/app/inspiration",
    ...(slug ? [`/app/inspiration/${slug}`] : []),
    "/app/agents",
    "/app/updates",
    "/app/settings/profile",
    "/app/settings/preferences",
    "/app/settings/assistant",
    "/app/settings/personalization",
    "/app/settings/account",
    "/app/settings/notifications",
    "/app/settings/data",
    ...(published ? [`/guides/${published}`] : []),
  ];

  for (const route of routes) {
    const errors = [];
    const record = (text) => errors.push(`${route}: ${text}`);
    const onConsole = (message) => {
      if (message.type() === "error") record(message.text());
    };
    const onPageError = (error) => record(error.message);
    const onResponse = (response) => {
      if (response.status() >= 500) {
        record(`${response.status()} ${response.url()}`);
      }
    };
    page.on("console", onConsole);
    page.on("pageerror", onPageError);
    page.on("response", onResponse);

    const response = await page.goto(route, { waitUntil: "networkidle" });
    expect(response?.status(), route).toBeLessThan(400);
    expect(new URL(page.url()).pathname, route).toBe(route);
    await expect(page.locator("body"), route).not.toBeEmpty();
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toHaveCount(0);
    expect(errors, route).toEqual([]);

    page.off("console", onConsole);
    page.off("pageerror", onPageError);
    page.off("response", onResponse);
  }
});
