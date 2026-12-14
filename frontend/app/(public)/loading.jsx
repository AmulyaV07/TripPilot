// Renders the loading application screen.
export default function PageLoading({ inset = false }) {
  return (
    <div
      className={inset ? "trip-loader trip-loader--inset" : "trip-loader"}
      role="status"
    >
      <span className="trip-loader__mark" aria-hidden="true">
        <span className="trip-loader__orbit" />
      </span>
      <span className="trip-loader__name">TripPilot</span>
      <p className="trip-loader__message">Loading your page…</p>
    </div>
  );
}
