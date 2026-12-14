// Tests the first-run product tour: shows once, steps forward, and can be skipped.
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProductTour } from "./product-tour.jsx";

const TOUR_KEY = "trippilot.tour.v1";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("product tour", () => {
  it("shows the first step on a first visit", async () => {
    render(<ProductTour />);
    expect(
      await screen.findByRole("heading", {
        name: "Build an itinerary",
      }),
    ).toBeTruthy();
  });

  it("advances through the steps and marks the tour done on the last one", async () => {
    const user = userEvent.setup();
    const onStartPlanning = vi.fn();
    render(<ProductTour onStartPlanning={onStartPlanning} />);
    await screen.findByRole("button", { name: "Next" });

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByRole("heading", { name: "Review sources" }),
    ).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByRole("heading", { name: "Set your defaults" });

    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByRole("heading", { name: "Save trip details" });

    await user.click(screen.getByRole("button", { name: /Start planning/ }));
    expect(window.localStorage.getItem(TOUR_KEY)).toBe("done");
    expect(onStartPlanning).toHaveBeenCalledOnce();
  });

  it("does not show again once it has been seen", async () => {
    window.localStorage.setItem(TOUR_KEY, "done");
    render(<ProductTour />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("can be skipped and remembers that choice", async () => {
    const user = userEvent.setup();
    render(<ProductTour />);
    await screen.findByRole("button", { name: "Skip for now" });
    await user.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(window.localStorage.getItem(TOUR_KEY)).toBe("done");
  });
});
