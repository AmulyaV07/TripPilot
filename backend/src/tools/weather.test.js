// Tests that a trip spanning the forecast horizon keeps the valid dates.
import { expect, it, vi } from "vitest";
import { createWeatherTool } from "./weather.js";

it("keeps covered trip dates and skips provider days with missing readings", async () => {
  const client = {
    getJson: vi.fn(async (url, { validate }) => {
      expect(new URL(url).searchParams.get("forecast_days")).toBe("16");
      return validate({
        daily: {
          time: ["2026-12-27", "2026-12-28", "2026-12-29"],
          temperature_2m_min: [14, 15, null],
          temperature_2m_max: [25, 26, null],
          precipitation_sum: [0, 1, null],
          weather_code: [0, 61, null],
        },
      });
    }),
  };
  const tool = createWeatherTool({
    client,
    config: { WEATHER_BASE_URL: "https://test.example" },
  });
  const forecast = await tool.run({
    lat: 23.26,
    lng: 77.4,
    startDate: "2026-12-28",
    endDate: "2027-01-01",
  });
  expect(forecast).toEqual({
    days: [
      {
        date: "2026-12-28",
        minC: 15,
        maxC: 26,
        precipitationMm: 1,
        summary: "Light rain",
      },
    ],
    source: "open-meteo",
    forecastWindow: { from: "2026-12-27", to: "2026-12-28" },
  });
});
