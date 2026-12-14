// Ranks options into at most four labelled picks, one option per label.
const COMFORT_RANK = { basic: 0, standard: 1, comfortable: 2 };

const byCheapest = (left, right) =>
  left.pricePerTraveler - right.pricePerTraveler ||
  left.durationMinutes - right.durationMinutes;

const byFastest = (left, right) =>
  left.durationMinutes - right.durationMinutes ||
  left.pricePerTraveler - right.pricePerTraveler;

const byComfort = (left, right) =>
  COMFORT_RANK[right.comfort] - COMFORT_RANK[left.comfort] ||
  left.pricePerTraveler - right.pricePerTraveler;

export function rankTransportOptions(options = []) {
  if (!options.length) return [];
  const maxPrice = Math.max(...options.map((item) => item.pricePerTraveler), 1);
  const maxDuration = Math.max(
    ...options.map((item) => item.durationMinutes),
    1,
  );
  const value = (item) =>
    item.pricePerTraveler / maxPrice + item.durationMinutes / maxDuration;
  const byValue = (left, right) =>
    value(left) - value(right) ||
    left.pricePerTraveler - right.pricePerTraveler;

  const picks = [];
  const add = (label, sorter) => {
    const next = [...options]
      .sort(sorter)
      .find((item) => !picks.some((pick) => pick.optionId === item.id));
    if (next) picks.push({ optionId: next.id, label });
  };
  add("cheapest", byCheapest);
  add("fastest", byFastest);
  add("most-comfortable", byComfort);
  add("best-value", byValue);
  return picks;
}
