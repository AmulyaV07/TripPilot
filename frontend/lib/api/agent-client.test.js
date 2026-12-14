// Tests destination isolation and errors from the live trip API.
import { expect, it, vi } from "vitest";
import { AgentApiClient } from "./agent-client.js";

it("loads discoveries from the trip being viewed", async () => {
  const client = new AgentApiClient();
  const latest = vi.spyOn(client, "latestCompletedRun");
  const entities = vi.spyOn(client, "getTripEntities").mockResolvedValue({
    stays: [],
    attractions: [{ id: "fort", name: "Fort", source: "catalogue" }],
  });

  await expect(
    client.listDiscoveries({
      id: "run-older-trip",
      destination: { city: "Jaipur" },
    }),
  ).resolves.toMatchObject([
    { id: "fort", tripId: "run-older-trip", source: "catalogue" },
  ]);
  expect(entities).toHaveBeenCalledWith("run-older-trip");
  expect(latest).not.toHaveBeenCalled();
});

it("reports backend failure when loading a saved trip", async () => {
  const client = new AgentApiClient(async () =>
    Response.json({ userMessage: "Trip service offline" }, { status: 503 }),
  );
  await expect(client.getTrip("run-unavailable")).rejects.toThrow(
    "Trip service offline",
  );
});
