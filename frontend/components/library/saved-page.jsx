// Saved places and collections, with reorder, share and delete.
import { useState } from "react";
import { ArrowDown, ArrowUp, Bookmark, Share2, Trash2 } from "lucide-react";
import {
  useAddCollectionItem,
  useCollections,
  useCreateCollection,
  useDeleteCollection,
  useRemoveCollectionItem,
  useRemoveSavedPlace,
  useReorderCollection,
  useSavedPlaces,
  useShareCollection,
  useUpdateCollection,
} from "../../lib/api/queries.js";
import { Button } from "../ui/button";
import { placePhoto } from "../../lib/guide-images.js";
import { SharePlace } from "./share-place.jsx";
import "../../app/control.css";

export function SavedPage() {
  const saved = useSavedPlaces();
  const collections = useCollections();
  const removeSaved = useRemoveSavedPlace();
  const createCollection = useCreateCollection();
  const [name, setName] = useState("");
  const [share, setShare] = useState(null);
  const [copyState, setCopyState] = useState("");

  const submitCollection = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    createCollection.mutate(
      { name: name.trim(), description: "" },
      { onSuccess: () => setName("") },
    );
  };

  return (
    <section className="library-page">
      <header className="library-heading">
        <div>
          <p className="library-eyebrow">Your library</p>
          <h1 className="display-font">Saved</h1>
          <p>Save places and group them into collections.</p>
        </div>
        <span className="library-count">
          <Bookmark aria-hidden="true" /> {saved.data?.length ?? 0} places
        </span>
      </header>

      {saved.isLoading ? (
        <p className="library-muted">Loading your places…</p>
      ) : null}
      {saved.isError ? (
        <p className="library-error">
          Saved places could not be loaded. Reload the page to try again.
        </p>
      ) : null}
      {removeSaved.isError ? (
        <p className="library-error" role="alert">
          Could not remove the saved place.
        </p>
      ) : null}

      <div className="library-split">
        <div className="library-panel">
          <h2>Places</h2>
          {saved.data?.length ? (
            <ul className="library-place-list">
              {saved.data.map((place) => (
                <li key={place.id}>
                  {place.image || placePhoto(place.name)?.image ? (
                    <img
                      alt=""
                      className="library-thumb"
                      loading="lazy"
                      src={place.image ?? placePhoto(place.name).image}
                    />
                  ) : null}
                  <div>
                    <strong>{place.name}</strong>
                    <span>{place.note ?? place.type}</span>
                  </div>
                  <div className="library-row-actions">
                    {collections.data?.length ? (
                      <AddToCollection
                        collections={collections.data}
                        place={place}
                      />
                    ) : null}
                    <SharePlace place={place} />
                    <Button
                      aria-label={`Remove ${place.name}`}
                      variant="ghost"
                      onClick={() => removeSaved.mutate(place.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="library-muted">
              Nothing saved yet. Save a place from a guide and it will appear
              here.
            </p>
          )}
        </div>

        <div className="library-panel">
          <h2>Collections</h2>
          <form className="library-inline-form" onSubmit={submitCollection}>
            <input
              aria-label="New collection name"
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
              placeholder="Weekend ideas"
              value={name}
            />
            <Button
              disabled={!name.trim() || createCollection.isPending}
              type="submit"
            >
              Create
            </Button>
          </form>
          {createCollection.isError ? (
            <p className="library-error" role="alert">
              Could not create the collection. Try again.
            </p>
          ) : null}
          {collections.isError ? (
            <p className="library-error" role="alert">
              Could not load collections.
            </p>
          ) : null}
          {collections.data?.length ? (
            <div className="library-collection-list">
              {collections.data.map((collection) => (
                <CollectionCard
                  collection={collection}
                  key={collection.id}
                  onShare={(url) => {
                    setCopyState("");
                    setShare(url);
                  }}
                  savedPlaces={saved.data ?? []}
                />
              ))}
            </div>
          ) : (
            <p className="library-muted">No collections yet.</p>
          )}
          {share ? (
            <p className="library-share">
              <a
                className="library-link"
                href={share}
                target="_blank"
                rel="noreferrer"
              >
                Open collection link
              </a>
              <Button
                variant="ghost"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(share);
                    setCopyState("Link copied.");
                  } catch {
                    setCopyState(
                      "Could not copy the link. Open it to copy the address.",
                    );
                  }
                }}
              >
                Copy
              </Button>
              <span role="status">{copyState}</span>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function AddToCollection({ collections, place }) {
  const addItem = useAddCollectionItem();
  return (
    <div>
      <select
        aria-label={`Add ${place.name} to a collection`}
        defaultValue=""
        disabled={addItem.isPending}
        onChange={(event) => {
          if (!event.target.value) return;
          addItem.mutate({
            id: event.target.value,
            item: {
              placeId: place.id,
              name: place.name,
              lat: place.lat,
              lng: place.lng,
              type: place.type,
            },
          });
          event.target.value = "";
        }}
      >
        <option value="">Add to…</option>
        {collections.map((collection) => (
          <option key={collection.id} value={collection.id}>
            {collection.name}
          </option>
        ))}
      </select>
      {addItem.isError ? (
        <p className="library-error" role="alert">
          Could not add this place.
        </p>
      ) : null}
    </div>
  );
}

function CollectionCard({ collection, onShare, savedPlaces }) {
  const update = useUpdateCollection();
  const remove = useDeleteCollection();
  const removeItem = useRemoveCollectionItem();
  const reorder = useReorderCollection();
  const share = useShareCollection();
  const [name, setName] = useState(collection.name);

  const move = (index, direction) => {
    const ids = collection.items.map((item) => item.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutate({ id: collection.id, itemIds: ids });
  };

  return (
    <article className="library-collection">
      <header>
        <input
          aria-label="Collection name"
          maxLength={80}
          onBlur={() => {
            const next = name.trim();
            if (next && next !== collection.name) {
              update.mutate({ id: collection.id, patch: { name: next } });
            }
          }}
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
        <div className="library-row-actions">
          <Button
            aria-label={`Share ${collection.name}`}
            disabled={share.isPending}
            variant="ghost"
            onClick={() =>
              share.mutate(collection.id, {
                onSuccess: ({ token }) =>
                  onShare(
                    `${window.location.origin}/share/collections/${encodeURIComponent(token)}`,
                  ),
              })
            }
          >
            <Share2 aria-hidden="true" />
          </Button>
          <Button
            aria-label={`Delete ${collection.name}`}
            disabled={remove.isPending}
            variant="ghost"
            onClick={() => remove.mutate(collection.id)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </header>
      {[update, share, remove, reorder, removeItem].some(
        (action) => action.isError,
      ) ? (
        <p className="library-error" role="alert">
          Could not update the collection. Try again.
        </p>
      ) : null}
      {collection.items.length ? (
        <ol>
          {collection.items.map((item, index) => (
            <li key={item.id}>
              <span>{item.name}</span>
              <div className="library-row-actions">
                <Button
                  aria-label={`Move ${item.name} up`}
                  disabled={index === 0 || reorder.isPending}
                  variant="ghost"
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  aria-label={`Move ${item.name} down`}
                  disabled={
                    index === collection.items.length - 1 || reorder.isPending
                  }
                  variant="ghost"
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  aria-label={`Remove ${item.name} from ${collection.name}`}
                  variant="ghost"
                  onClick={() =>
                    removeItem.mutate({ id: collection.id, itemId: item.id })
                  }
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="library-muted">
          {savedPlaces.length
            ? "Add a saved place with the dropdown on the left."
            : "Save a place first, then add it here."}
        </p>
      )}
    </article>
  );
}
