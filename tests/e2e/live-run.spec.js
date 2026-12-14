// Smoke tests the demo run page against the live API in demo mode.
import { expect, test } from "@playwright/test";
import { seedSession } from "./session.js";

test("happy path completes every stage", async ({ page }) => {
  await page.goto("/dev/run");
  await page.getByLabel("Demo scenarios").selectOption("happy");
  await page.getByText("Developer details", { exact: true }).click();

  await expect(page.getByLabel("validation: Done")).toBeVisible();
  await expect(page.getByLabel("finalize: Done")).toBeVisible({
    timeout: 45000,
  });
  await expect(page.getByRole("status")).toHaveText("Ready");
});

test("Atlantis fails place resolution and skips later stages", async ({
  page,
}) => {
  await page.goto("/dev/run");
  await page.getByLabel("Demo scenarios").selectOption("atlantis");
  await page.getByText("Developer details", { exact: true }).click();

  await expect(page.getByLabel("validation: Done")).toBeVisible({
    timeout: 45000,
  });
  await expect(page.getByLabel("geocoding: Couldn't finish")).toBeVisible();
  // Skipped stages stay in the record even when the card hides them.
  await expect(
    page.getByRole("listitem", { name: "budget: Skipped" }),
  ).toBeAttached();
  await expect(
    page.getByRole("listitem", { name: "finalize: Skipped" }),
  ).toBeAttached();
  await expect(page.getByRole("status")).toHaveText("Couldn't finish");
});

test("plans a trip in the workspace and reopens the saved itinerary", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-plan",
    name: "Planner tester",
    email: "planner@demo.test",
    baseURL,
  });
  await page.goto("/app/plan");
  await page.getByLabel("Leaving from").fill("Bengaluru");
  await page.getByLabel("Going to").fill("Goa");
  await page.getByLabel("Total budget").fill("40000");
  await page.getByRole("button", { name: "Plan this trip" }).click();
  await page.getByRole("button", { name: "Confirm and plan" }).click();
  await expect(
    page.getByRole("button", { name: "Open the plan" }),
  ).toBeVisible();
  const progress = page.getByLabel("Trip planning progress");
  await expect(
    progress
      .getByRole("list", { name: "Planning overview" })
      .getByRole("listitem"),
  ).toHaveCount(5);
  const agents = progress.getByRole("region", { name: "Planning agents" });
  await expect(agents.getByText("Transport research")).toBeVisible();
  await expect(agents.getByText("Food research")).toBeVisible();
  await expect(agents.getByText("Itinerary critic")).toBeVisible();
  const watchLink = page.getByRole("link", { name: "Set a rain watch" });
  const watchUrl = new URL(await watchLink.getAttribute("href"), page.url());
  expect(watchUrl.searchParams.get("city")).toBe("Goa");
  await expect(progress.getByText("Developer details")).toHaveCount(0);
  await expect(page.getByText(/critic repair/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Open the plan" }).click();
  await expect(page).toHaveURL(/\/app\/trips\/run-/);
  const tripPath = new URL(page.url()).pathname;
  const requests = [];
  const record = (request) => requests.push(new URL(request.url()).pathname);
  page.on("request", record);
  await page.goto(tripPath);
  const workspace = page.getByRole("main", { name: "Trip workspace" });
  await expect(
    workspace.getByRole("region", { name: "Getting there" }),
  ).toBeVisible();
  await expect(
    workspace.getByRole("button", { name: "Show map" }),
  ).toBeVisible();
  await expect(workspace.getByRole("region", { name: "Trip map" })).toHaveCount(
    0,
  );
  expect(
    requests.filter(
      (path) => path === `/api/trips/${tripPath.split("/").at(-1)}/stages`,
    ),
  ).toHaveLength(1);
  expect(
    requests.filter(
      (path) =>
        /\/(bookings|media|preferences|events)$/.test(path) &&
        path.startsWith("/api/"),
    ),
  ).toEqual([]);
  expect(requests).not.toContain("/api/trips");
  await page.waitForLoadState("networkidle");
  await test.info().attach("saved-trip-initial-api-requests", {
    body: JSON.stringify(requests.filter((path) => path.startsWith("/api/"))),
    contentType: "application/json",
  });

  await workspace.getByText("Planning agents", { exact: true }).first().click();
  await expect(
    workspace.getByRole("region", { name: "Planning agents" }),
  ).toBeVisible();
  await workspace.getByText("Food and dining", { exact: true }).first().click();
  await expect(
    workspace.getByRole("region", { name: "Food and dining" }),
  ).toContainText("estimated meal allowance");
  await workspace.getByText("Local events", { exact: true }).click();
  await expect
    .poll(() => requests.filter((path) => path === "/api/events").length)
    .toBe(1);
  await expect(
    workspace.getByRole("textbox", { name: "Trip note" }),
  ).toHaveCount(0);
  await expect(
    workspace.getByRole("region", { name: "Trip places" }),
  ).toBeVisible();
  await workspace.getByText("Weather and rain alerts", { exact: true }).click();
  const forecast = workspace.getByRole("region", { name: "Trip forecast" });
  await expect(forecast.getByText("Sample weather")).toBeVisible();
  await expect(forecast.getByText(/mm precipitation/).first()).toBeVisible();
  await forecast.getByRole("link", { name: "Set a rain watch" }).click();
  const dates = new URL(page.url()).searchParams;
  await expect(page.getByLabel("City")).toHaveValue(/Goa/);
  await expect(page.getByLabel("First day")).toHaveValue(dates.get("from"));
  await expect(page.getByLabel("Last day")).toHaveValue(dates.get("to"));
  await page.goBack();
  await workspace.getByRole("link", { name: /Calendar & export/ }).click();
  const calendarDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export .ics" }).click();
  expect((await calendarDownload).suggestedFilename()).toMatch(/\.ics$/);
  expect(requests).not.toContain("/api/trips");
  page.off("request", record);
  await page.goto(`${tripPath}/itinerary`);
  await expect(
    page.getByRole("heading", { name: "Your itinerary" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Copy itinerary" }),
  ).toBeVisible();
});

test("Jaipur transport options fit their cards on desktop, tablet and mobile", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-transport-layout",
    name: "Planner tester",
    email: "transport@demo.test",
    baseURL,
  });
  await page.goto(
    `/app/plan?${new URLSearchParams({
      origin: "New Delhi",
      destination: "Jaipur, Rajasthan, India",
      budget: "30000",
    })}`,
  );
  await expect(page.getByLabel("Leaving from")).toHaveValue("New Delhi");
  await page.getByRole("button", { name: "Plan this trip" }).click();
  await page.getByRole("button", { name: "Confirm and plan" }).click();
  await page.getByRole("button", { name: "Open the plan" }).click();
  const cards = page
    .getByRole("region", { name: "Getting there" })
    .getByRole("article");

  for (const width of [1440, 820, 375]) {
    await page.setViewportSize({ width, height: 950 });
    await expect(cards.first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(cards.first()).toContainText("₹");
    const clipped = await cards.evaluateAll((elements) =>
      elements.flatMap((card) => {
        const bounds = card.getBoundingClientRect();
        return [
          ...card.querySelectorAll("strong, em, p, div > span, footer > *"),
        ]
          .filter((element) => {
            const child = element.getBoundingClientRect();
            return (
              element.scrollWidth > element.clientWidth + 1 ||
              child.left < bounds.left ||
              child.right > bounds.right
            );
          })
          .map((element) => element.textContent);
      }),
    );
    expect(clipped, `Clipped labels at ${width}px`).toEqual([]);
  }

  // The interaction test supplies tiles locally. It never downloads map tiles in CI.
  await page.route(/arcgisonline\.com/, (route) =>
    route.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+XG/gAAAAASUVORK5CYII=",
        "base64",
      ),
    }),
  );
  await page.getByRole("button", { name: "Show map" }).click();
  const map = page.getByRole("region", { name: "Trip map" });
  await expect(map).toBeVisible();
  const stopPicker = page.getByRole("combobox", { name: "Find a mapped stop" });
  const allStops = await stopPicker.getByRole("option").count();
  expect(allStops).toBeGreaterThan(1);
  await stopPicker.selectOption({ index: 1 });
  await expect(map.locator(".trip-map-marker.is-active")).toHaveCount(1);
  await expect(map.getByText(/Powered by Esri/)).toBeVisible();
  const scope = page.getByRole("group", { name: "Map stop filter" });
  await scope.getByRole("button", { name: /^Day \d+$/ }).click();
  expect(await stopPicker.getByRole("option").count()).toBeLessThanOrEqual(
    allStops,
  );
  await page.getByRole("button", { name: "Fit stops" }).click();
  await page.getByRole("button", { name: "Hide map" }).click();
  await expect(map).toHaveCount(0);
});

test("a location choice resubmits the human-readable place without coordinates", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-location-choice",
    name: "Planner tester",
    email: "choice@demo.test",
    baseURL,
  });
  const runId = "run-location-choice";
  const selected = "Jaipur, Rajasthan, India";
  await page.route("**/api/trips", (route) => {
    const request = route.request();
    if (
      request.method() === "POST" &&
      request.postDataJSON().destination.city === "Jaipur"
    ) {
      return route.fulfill({ status: 202, json: { runId } });
    }
    return route.continue();
  });
  await page.route(`**/api/trips/${runId}/events`, (route) =>
    route.fulfill({
      contentType: "text/event-stream",
      body: `event: done\ndata: ${JSON.stringify({
        type: "done",
        runId,
        status: "failed",
        failure: {
          code: "AMBIGUOUS_LOCATION",
          message: "Choose which destination you mean.",
          location: {
            field: "destination",
            choices: [selected, "Jaipur, West Bengal, India"],
          },
        },
      })}\n\n`,
    }),
  );
  await page.goto("/app/plan");
  await page.getByLabel("Leaving from").fill("New Delhi");
  await page.getByLabel("Leaving from").fill("New Delhi");
  await page.getByLabel("Total budget").fill("30000");
  await page.getByLabel("Going to").fill("Jaipur");
  await page.getByLabel("Total budget").fill("30000");
  await page.getByRole("button", { name: "Plan this trip" }).click();
  await page.getByRole("button", { name: "Confirm and plan" }).click();
  const retried = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/trips") && request.method() === "POST",
  );
  await page.getByRole("button", { name: selected, exact: true }).click();
  const trip = (await retried).postDataJSON();
  expect(trip.origin).toEqual({ city: "New Delhi" });
  expect(trip.destination).toEqual({ city: selected });
  await expect(page.getByRole("button", { name: "Open the plan" })).toBeVisible(
    { timeout: 20_000 },
  );
});

test("travel chat remembers a city and runs another specialist without a trip", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-research-chat",
    name: "Assistant tester",
    email: "research-chat@demo.test",
    baseURL,
  });
  const tripPost = [];
  page.on("request", (request) => {
    if (
      request.method() === "POST" &&
      new URL(request.url()).pathname === "/api/trips"
    )
      tripPost.push(request.url());
  });
  await page.goto("/app/chats/new");
  const draft = page.getByRole("textbox", { name: "Ask a travel question" });
  await draft.fill("Find things to do in Jaipur, Rajasthan, India");
  await page.getByRole("button", { name: "Send" }).click();
  const answer = page.getByRole("article", { name: "Assistant reply" }).last();
  await expect(
    answer.getByText(/Attractions research for Jaipur/),
  ).toBeVisible();
  await answer
    .getByRole("button", { name: "Save", exact: true })
    .first()
    .click();
  await expect(
    answer.getByRole("button", { name: "Saved", exact: true }),
  ).toBeVisible();
  await draft.fill("What is the weather tomorrow?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(answer.getByText(/Weather research for Jaipur/)).toBeVisible();
  await expect(answer.getByText(/Sample forecast/)).toBeVisible();
  await expect(
    answer.getByRole("link", { name: "Set a rain watch" }),
  ).toBeVisible();
  expect(tripPost).toHaveLength(0);
});

test("research tools are separate pages in the desktop sidebar and mobile menu", async ({
  page,
  baseURL,
}) => {
  await seedSession(page, {
    id: "acct-research-navigation",
    name: "Navigation tester",
    email: "research-navigation@demo.test",
    baseURL,
  });
  await page.goto("/app/agents");
  await expect(
    page.getByRole("heading", { name: "New rain watch" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Research agents" }),
  ).toHaveCount(0);
  const sidebar = page.getByRole("navigation", {
    name: "Workspace",
    exact: true,
  });
  const explore = sidebar.getByRole("link", { name: "Explore", exact: true });
  const compactY = (await explore.boundingBox()).y;
  await explore.focus();
  await expect(page.locator(".app-sidebar")).toHaveClass(/is-expanded/);
  expect((await explore.boundingBox()).y).toBe(compactY);
  await page.getByRole("button", { name: "Search TripPilot" }).focus();
  for (const label of ["Explore", "Dining", "Weather", "Stays"]) {
    await sidebar.getByRole("link", { name: label, exact: true }).click();
    await expect(
      page.getByRole("heading", { name: label, exact: true }),
    ).toBeVisible();
    await expect(
      sidebar.getByRole("link", { name: label, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByLabel("Destination city")).toBeVisible();
  }
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByRole("button", { name: "More workspace pages" }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Explore", exact: true })
    .click();
  await page.getByLabel("Destination city").fill("Jaipur, Rajasthan, India");
  await page.getByRole("button", { name: "Find attractions" }).click();
  const results = page.getByRole("region", { name: "Research results" });
  await expect(results.getByRole("heading", { name: /Jaipur/ })).toBeVisible();
  await expect(
    results.getByRole("button", { name: "Map", exact: true }).first(),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
