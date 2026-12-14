// Checks saved forecast coverage and the rain watch handoff.
// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TripForecast } from "./trip-forecast.jsx";

afterEach(cleanup);

const trip = {
  destination: { city: "Jaipur, Rajasthan, India", country: "India" },
  departureDate: "2026-12-15",
  returnDate: "2026-12-18",
};
const reading = { summary: "Clear", minC: 14, maxC: 25, precipitationMm: 0 };

it("shows the covered dates without filling missing dates or calling samples live", () => {
  render(
    <MemoryRouter>
      <TripForecast
        trip={trip}
        days={[
          { ...reading, date: "2026-12-16" },
          { ...reading, date: "2026-12-15" },
          { ...reading, date: "2026-12-14" },
        ]}
        source="fixtures"
        forecastWindow={{ from: "2026-12-14", to: "2026-12-16" }}
      />
    </MemoryRouter>,
  );
  expect(screen.getByText("Sample weather")).toBeTruthy();
  expect(screen.getByText(/The forecast covered/)).toBeTruthy();
  expect(screen.getAllByRole("time").map((time) => time.dateTime)).toEqual([
    "2026-12-15",
    "2026-12-16",
  ]);
  const link = screen.getByRole("link", { name: "Set a rain watch" });
  const watchUrl = new URL(link.getAttribute("href"), "http://localhost");
  expect(Object.fromEntries(watchUrl.searchParams)).toEqual({
    city: "Jaipur, Rajasthan, India",
    from: "2026-12-15",
    to: "2026-12-18",
  });
});

it("keeps the rain watch available when the trip has no readings", () => {
  render(
    <MemoryRouter>
      <TripForecast trip={trip} />
    </MemoryRouter>,
  );
  expect(screen.getByText(/No forecast readings/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "Set a rain watch" })).toBeTruthy();
});
