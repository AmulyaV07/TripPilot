// Verifies the dining panel distinguishes sourced results from unavailable data.
// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { TripDining } from "./trip-dining.jsx";

afterEach(cleanup);

it("shows a sourced dining result and the meal allowance already in the budget", () => {
  const dining = {
    status: "ok",
    data: {
      source: "Sample source",
      places: [
        {
          id: "osm-node-10",
          name: "Mapped restaurant",
          sourceUrl: "https://example.org/place/10",
        },
      ],
    },
  };
  render(
    <TripDining
      city="Jaipur"
      dining={dining}
      breakdown={{ currency: "INR", lines: { food: 2400 } }}
    />,
  );
  expect(screen.getByText("Mapped restaurant")).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Map entry" }).getAttribute("href"),
  ).toBe("https://example.org/place/10");
  expect(
    screen.getByText(/₹2,400 estimated meal allowance, already included/),
  ).toBeTruthy();
});

it("shows a manual search without suggesting a restaurant when the provider fails", () => {
  render(
    <TripDining city="Jaipur" dining={{ status: "degraded", data: null }} />,
  );
  expect(
    screen.getByText("Dining guidance is unavailable for this run."),
  ).toBeTruthy();
  expect(screen.getByRole("link", { name: /Wikivoyage/ })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Map entry" })).toBeNull();
});
