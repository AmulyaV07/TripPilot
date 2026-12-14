// @vitest-environment jsdom
// Tests the run test module.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  runScenarioSchema,
  runStreamEventSchema,
} from "@trippilot/shared/schemas";
import { MockApiClient } from "../api/mock-client";
import { fixturePlaces } from "../mock/fixtures";
import { runScenarioEvents } from "./scenarios";
import { initialRunState, runReducer } from "./reducer";
import { replayRunEvents } from "./replay";
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});
const scenarios = runScenarioSchema.options;
function reduceScenario(scenario) {
  const events = runScenarioEvents(scenario, `run-${scenario}`);
  const state = events.reduce(runReducer, initialRunState(`run-${scenario}`));
  return { events, state };
}
describe("mock run scenario reducer", () => {
  it.each(scenarios)(
    "reduces %s into its expected gate outcome",
    (scenario) => {
      const { events, state } = reduceScenario(scenario);
      expect(
        events.every((event) => runStreamEventSchema.safeParse(event).success),
      ).toBe(true);
      if (scenario === "transport_down") {
        expect(state.status).toBe("failed");
        expect(state.failure?.reason).toBe("UpstreamError");
        expect(
          state.stages.find((stage) => stage.name === "transport")?.status,
        ).toBe("failed");
        expect(
          state.stages.filter((stage) => stage.status === "skipped").length,
        ).toBeGreaterThan(0);
      } else if (scenario === "atlantis") {
        expect(state.status).toBe("failed");
        expect(
          state.stages.find((stage) => stage.name === "geocoding")?.status,
        ).toBe("failed");
        expect(
          state.stages
            .filter(
              (stage) =>
                stage.name !== "validation" && stage.name !== "geocoding",
            )
            .every((stage) => stage.status === "skipped"),
        ).toBe(true);
      } else if (scenario === "past_date") {
        expect(state.status).toBe("failed");
        expect(
          state.stages.find((stage) => stage.name === "validation")?.status,
        ).toBe("failed");
        expect(
          state.stages.filter((stage) => stage.status === "skipped").length,
        ).toBe(state.stages.length - 1);
      } else if (scenario === "budget_too_low") {
        expect(state.status).toBe("failed");
        expect(state.failure?.reason).toBe("GateFailure");
        expect(state.failure?.message).toContain("after 2 re-plans");
        expect(
          state.stages.find((stage) => stage.name === "budget")?.durationMs,
        ).toBeGreaterThan(0);
        expect(
          state.stages.find((stage) => stage.name === "planner")?.durationMs,
        ).toBeGreaterThan(800);
      } else if (scenario === "weather_down") {
        expect(state.status).toBe("partial");
        expect(
          state.stages.find((stage) => stage.name === "weather")?.status,
        ).toBe("degraded");
        expect(state.failure).toBeUndefined();
      } else {
        expect(state.status).toBe("completed");
        expect(state.failure).toBeUndefined();
        expect(
          state.stages.find((stage) => stage.name === "critic")?.status,
        ).toBe("ok");
      }
      if (scenario === "hallucination") {
        expect(
          state.stages.find((stage) => stage.name === "critic")?.durationMs,
        ).toBeGreaterThan(100);
        expect(
          state.messages.some((message) =>
            message.includes("repairing the plan once"),
          ),
        ).toBe(true);
      }
    },
  );
  it("marks the active stage failed if the stream drops during work", () => {
    const runId = "stream-drop";
    const events = [
      { type: "run.started", runId, summary: "Starting" },
      { type: "stage.started", runId, stage: "stay" },
      {
        type: "run.failed",
        runId,
        reason: "UpstreamError",
        message: "Connection lost.",
      },
    ];
    const state = events.reduce(runReducer, initialRunState(runId));
    expect(state.stages.find((stage) => stage.name === "stay")?.status).toBe(
      "failed",
    );
    expect(state.stages.find((stage) => stage.name === "weather")?.status).toBe(
      "skipped",
    );
  });
});
describe("mock run replay and persistence", () => {
  it("replays validated events in their original order without waiting", async () => {
    const expected = runScenarioEvents("happy", "replay-order");
    const actual = [];
    const requestedDelays = [];
    await replayRunEvents(
      expected,
      (event) => actual.push(event),
      async (minimum, maximum) => {
        requestedDelays.push([minimum, maximum]);
      },
    );
    expect(actual).toEqual(expected);
    expect(requestedDelays).toHaveLength(expected.length);
    expect(
      requestedDelays.every(
        ([minimum, maximum]) => minimum === 600 && maximum === 1800,
      ),
    ).toBe(true);
  });
  it("streams a mock run without a network request", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const client = new MockApiClient();
    const events = [];
    const { runId } = await client.startRun("atlantis");
    await client.subscribeToRun(runId, "atlantis", (event) =>
      events.push(event),
    );

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(events.map((event) => event.type)).toContain("run.failed");
    expect(events.every((event) => event.runId === runId)).toBe(true);
  });
  it("keeps trips and saved items for a new client instance", async () => {
    const firstClient = new MockApiClient();
    const trips = await firstClient.listTrips();
    const saved = await firstClient.listSaved();
    const miramar = fixturePlaces.find((place) => place.id === "place-miramar");
    expect(miramar).toBeDefined();
    if (!miramar) return;
    await firstClient.saveItem({
      ...miramar,
      savedAt: "2027-01-18T09:00:00.000Z",
    });
    const reloadedClient = new MockApiClient();
    expect((await reloadedClient.listTrips()).map((trip) => trip.id)).toEqual(
      trips.map((trip) => trip.id),
    );
    expect(
      (await reloadedClient.listSaved()).map((place) => place.id),
    ).toContain("place-miramar");
    expect(localStorage.length).toBeGreaterThan(0);
    expect(saved.some((place) => place.id === "place-miramar")).toBe(false);
  });
});
