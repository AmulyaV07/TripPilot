// Checks the importable workflow's city-only input and location-choice response.
import { describe, expect, it } from "vitest";
import workflow from "../../../n8n/jaipur-trip.json" with { type: "json" };

function runCode(nodeName, input) {
  const source = workflow.nodes.find(({ name }) => name === nodeName).parameters
    .jsCode;
  return new Function("$json", source)(input)[0];
}

describe("n8n trip workflow", () => {
  it("passes names and trip details from the webhook to Fastify", () => {
    const input = {
      origin: "New Delhi",
      destination: "Jaipur, Rajasthan, India",
      departureDate: "2027-05-10",
      returnDate: "2027-05-13",
      travelers: 2,
      budget: 30000,
      preferredModes: ["train"],
    };
    const { trip } = runCode("Prepare trip inputs", { body: input });
    expect(JSON.parse(JSON.stringify(trip))).toEqual({
      ...input,
      origin: { city: input.origin },
      destination: { city: input.destination },
    });
  });

  it("passes on names and the affected field for location-choice responses", () => {
    const failure = {
      code: "AMBIGUOUS_LOCATION",
      location: {
        field: "destination",
        choices: [
          "Springfield, Illinois, United States",
          "Springfield, Queensland, Australia",
        ],
      },
    };
    const stream = `event: done\ndata: ${JSON.stringify({ type: "done", runId: "run-123", status: "failed", failure })}\n\n`;
    expect(runCode("Read itinerary and agent trace", { stream })).toMatchObject(
      { httpStatus: 409, failure },
    );
  });

  it("forwards a Fastify input error without attempting to read a run", () => {
    const body = { code: "INVALID_REQUEST" };
    expect(
      runCode("Read itinerary and agent trace", { statusCode: 400, body }),
    ).toEqual({
      status: "failed",
      httpStatus: 400,
      failure: body,
    });
  });
});
