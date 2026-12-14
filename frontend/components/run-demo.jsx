"use client";
// Implements the run demo interface component.
import { useState } from "react";
import { AlertCircle, Play, Save } from "lucide-react";
import { runScenarioSchema } from "@trippilot/shared/schemas";
import { fixturePlaces } from "../lib/mock/fixtures";
import { apiClient, demoMode, scenarioDropdownVisible } from "../lib/api";
import { useSavedPlaces, useSavePlace, useTrips } from "../lib/api/queries";
import { useRun } from "../lib/run/use-run";
import { Button, Card } from "./ui";
import { RunProgress } from "./run-progress";
import { RunResult } from "./run-result";

const scenarios = [
  {
    id: "happy",
    label: "Happy path",
    description: "All seven stages complete with an in-budget itinerary.",
  },
  {
    id: "atlantis",
    label: "Atlantis",
    description: "Place resolution fails; later stages are skipped.",
  },
  {
    id: "past_date",
    label: "Past date",
    description: "Validation rejects a departure date in the past.",
  },
  {
    id: "weather_down",
    label: "Weather down",
    description: "Weather is unavailable; planning continues as partial.",
  },
  {
    id: "transport_down",
    label: "Transport down",
    description: "Critical transport failure stops downstream stages.",
  },
  {
    id: "budget_too_low",
    label: "Budget too low",
    description: "Two re-plans are attempted before the budget gate rejects.",
  },
  {
    id: "hallucination",
    label: "Hallucination injected",
    description: "One invented hotel is caught by the critic and repaired.",
  },
];

function ActiveRun({ runId, scenario }) {
  const state = useRun(runId, scenario);
  return (
    <div className="grid gap-5">
      <RunProgress diagnostics state={state} />
      <RunResult state={state} />
    </div>
  );
}

function MockDataSummary() {
  const trips = useTrips();
  const saved = useSavedPlaces();
  const savePlace = useSavePlace();
  const miramar = fixturePlaces.find((place) => place.id === "place-miramar");
  async function saveMiramar() {
    if (!miramar) return;
    await savePlace.mutateAsync({
      ...miramar,
      savedAt: new Date().toISOString(),
      note: "Added from the run demo.",
    });
  }
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
      <div>
        <p className="font-semibold">Mock data persists in this browser</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {trips.data?.length ?? "…"} trips · {saved.data?.length ?? "…"} saved
          places
        </p>
      </div>
      <Button onClick={saveMiramar} variant="outline">
        <Save aria-hidden="true" className="size-4" />{" "}
        {savePlace.isPending ? "Saving…" : "Save Miramar Beach"}
      </Button>
    </Card>
  );
}

export function RunDemo() {
  const [scenario, setScenario] = useState("happy");
  const [activeRun, setActiveRun] = useState();
  const [startingScenario, setStartingScenario] = useState();
  const [error, setError] = useState();

  async function start(scenarioValue) {
    const parsed = runScenarioSchema.safeParse(scenarioValue);
    if (!parsed.success) {
      setError("Choose one of the available demo run scenarios.");
      return;
    }
    setError(undefined);
    setStartingScenario(parsed.data);
    try {
      const run = await apiClient.startRun(parsed.data);
      setActiveRun(run);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not start the run.",
      );
    } finally {
      setStartingScenario(undefined);
    }
  }

  const selected = scenarios.find((entry) => entry.id === scenario);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-10 sm:px-8 sm:py-14">
      <header className="grid gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
          TripPilot · {demoMode ? "Mock run stream" : "Live run stream"}
        </p>
        <h1 className="display-font text-4xl font-semibold tracking-tight sm:text-5xl">
          Watch the agents plan a trip
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          Seven deterministic scenarios drive the same validated event contract
          the planner emits: stage progress, failure reasons, and the final
          result.
        </p>
      </header>

      {demoMode ? <MockDataSummary /> : null}

      {scenarioDropdownVisible ? (
        <Card className="flex flex-wrap items-end gap-3 p-4">
          <label className="grid gap-2 text-sm font-medium">
            Demo scenarios
            <select
              aria-label="Demo scenarios"
              className="min-w-56 rounded-xl border border-border bg-surface px-3 py-2 text-sm"
              disabled={startingScenario !== undefined}
              onChange={(event) => {
                setScenario(event.target.value);
                void start(event.target.value);
              }}
              value={scenario}
            >
              {scenarios.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>
          <Button
            disabled={startingScenario !== undefined}
            onClick={() => void start(scenario)}
            variant="secondary"
          >
            <Play aria-hidden="true" className="size-4" />
            {startingScenario ? "Starting…" : `Run ${selected.label}`}
          </Button>
          {selected ? (
            <p className="text-sm text-muted-foreground sm:ml-auto">
              {selected.description}
            </p>
          ) : null}
        </Card>
      ) : null}

      {error ? (
        <p className="flex items-center gap-2 text-sm text-danger" role="alert">
          <AlertCircle aria-hidden="true" className="size-4" />
          {error}
        </p>
      ) : null}
      {activeRun ? (
        <ActiveRun key={activeRun.runId} {...activeRun} />
      ) : (
        <Card className="p-6 text-sm text-muted-foreground">
          Choose a scenario to see the live stage stream.
        </Card>
      )}
    </div>
  );
}
