// Displays the timing and cost information present on an itinerary item.
export function itineraryTimeLabel(item) {
  if (item.startTime) {
    const localTime = new Date(`${item.startTime.slice(0, 19)}Z`);
    return new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(localTime);
  }
  if (item.title === "Local transport allowance") return "All day";
  return item.title.startsWith("Night at ")
    ? "Overnight stay"
    : "Time flexible";
}

export function itineraryCostLabel(item, currency, maximumFractionDigits = 0) {
  if (item.costUnestimated) return "Cost to confirm";
  if (item.costIncluded) return "Included in stay";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits,
  }).format(item.estimatedCost);
}
