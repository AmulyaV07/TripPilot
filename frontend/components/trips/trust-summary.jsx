// Trust summary card for a trip.
import { useDeveloperDetails } from "../../lib/settings/developer-details.js";

export function TrustSummary({
  verified = 0,
  estimated = 0,
  removed = 0,
  removedItems = [],
}) {
  const { showDeveloperDetails } = useDeveloperDetails();
  return (
    <section className="trust-summary-card">
      <h3>Trust summary</h3>
      <ul>
        <li>{verified} verified</li>
        <li>{estimated} estimated</li>
        <li>{removed} removed</li>
      </ul>
      {removed > 0 && (
        <details>
          <summary>
            {removed} unverified item{removed === 1 ? "" : "s"} removed
          </summary>
          {showDeveloperDetails && (
            <ul>
              {removedItems.map((item) => (
                <li key={`${item.code}-${item.message}`}>{item.message}</li>
              ))}
            </ul>
          )}
        </details>
      )}
    </section>
  );
}
