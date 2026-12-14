// Renders the shared TripPilot brand asset without repeating its link label.
export function BrandMark({ className = "" }) {
  return (
    <img alt="" className={`trip-brand-mark ${className}`} src="/icon.svg" />
  );
}
