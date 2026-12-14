// Displays the read-only places in a shared collection.
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { apiClient } from "../../lib/api/index.js";

export function SharedCollectionPage() {
  const { token } = useParams();
  const { data, isPending, isError } = useQuery({
    queryKey: ["collections", "shared", token],
    queryFn: () => apiClient.getSharedCollection(token),
    retry: false,
  });

  return (
    <main className="public-main library-page">
      {isPending ? (
        <p role="status">Loading collection…</p>
      ) : isError || !data ? (
        <section>
          <h1 className="display-font">Collection unavailable</h1>
          <p>Check the link or ask the owner for a new one.</p>
          <Link className="library-link" to="/">
            TripPilot home
          </Link>
        </section>
      ) : (
        <article className="library-guide">
          <h1 className="display-font">{data.name}</h1>
          {data.description ? <p>{data.description}</p> : null}
          {data.items.length ? (
            <ul className="library-place-list">
              {data.items.map((item) => (
                <li key={item.id}>{item.name}</li>
              ))}
            </ul>
          ) : (
            <p>No places in this collection yet.</p>
          )}
        </article>
      )}
    </main>
  );
}
