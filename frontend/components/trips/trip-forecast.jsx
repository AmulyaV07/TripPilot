// Shows the trip's saved forecast and links to ongoing rain monitoring.
import { Link } from "react-router-dom";

const dateLabel = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

export function TripForecast({
  trip,
  days = [],
  source,
  forecastWindow,
  loading,
}) {
  const { city, country } = trip.destination;
  const watchParams = new URLSearchParams({
    city: [
      ...new Set(
        [...city.split(",").map((part) => part.trim()), country].filter(
          Boolean,
        ),
      ),
    ].join(", "),
    from: trip.departureDate,
    to: trip.returnDate,
  });
  const readings = days
    .filter(({ date }) => date >= trip.departureDate && date <= trip.returnDate)
    .sort((first, second) => first.date.localeCompare(second.date));
  const sourceLabel =
    {
      fixtures: "Sample weather",
      "open-meteo": "Open-Meteo forecast saved with this trip",
      "open-meteo (cached)": "Cached Open-Meteo forecast saved with this trip",
    }[source] ?? source;

  return (
    <section className="trip-forecast" aria-label="Trip forecast">
      {readings.length ? (
        <>
          {sourceLabel ? <p>{sourceLabel}</p> : null}
          <ul className="trip-forecast-days">
            {readings.map(({ date, minC, maxC, summary, precipitationMm }) => (
              <li key={date}>
                <strong>
                  <time dateTime={date}>{dateLabel(date)}</time>
                </strong>
                <span>{summary}</span>
                <span>
                  {minC}°C to {maxC}°C · {precipitationMm} mm precipitation
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : loading ? (
        <p role="status">Loading forecast…</p>
      ) : (
        <p>No forecast readings were recorded for these trip dates.</p>
      )}
      {forecastWindow &&
      (trip.departureDate < forecastWindow.from ||
        trip.returnDate > forecastWindow.to) ? (
        <p>
          The forecast covered {dateLabel(forecastWindow.from)} to{" "}
          {dateLabel(forecastWindow.to)}.
        </p>
      ) : null}
      <Link
        className="ui-button ui-button-outline"
        to={`/app/agents?${watchParams}`}
      >
        Set a rain watch
      </Link>
    </section>
  );
}
