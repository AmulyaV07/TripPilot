// Every threshold the critic uses, in one place.
export const CRITIC_RULES = Object.freeze({
  dayStartHour: 6,
  dayEndHour: 23,
  heavyRainMm: 2,
  heavyRainSummaries: ["Heavy rain", "Thunderstorm"],
  outdoorPattern: /beach|falls|fort|lake|park|garden|viewpoint|cliff/i,
});

export const MAX_CRITIQUES = 2;

export const DAY_MS = 24 * 60 * 60 * 1000;
