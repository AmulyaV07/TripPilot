// Trip uploads: images and PDFs up to 5 MB, stored with the trip.
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FileText, Trash2, Upload } from "lucide-react";
import {
  ALLOWED_MEDIA_TYPES,
  MAX_MEDIA_BYTES,
} from "@trippilot/shared/schemas";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { Modal } from "../ui/modal.jsx";

const typeLabels = "JPG, PNG, WEBP, GIF or PDF";

const sizeLabel = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export default function TripMediaPage({ client = apiClient }) {
  const { tripId = "" } = useParams();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState(null);

  const tripQuery = useQuery({
    queryKey: ["trips", tripId],
    queryFn: () => client.getTrip(tripId),
    enabled: Boolean(tripId),
  });
  const mediaQuery = useQuery({
    queryKey: ["trip-media", tripId],
    queryFn: () => client.listTripMedia(tripId),
    enabled: Boolean(tripId),
  });

  const upload = useMutation({
    mutationFn: (file) => client.uploadTripMedia(tripId, file),
    onSuccess: async () => {
      setError("");
      await queryClient.invalidateQueries({ queryKey: ["trip-media", tripId] });
    },
    onError: (uploadError) =>
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "That file could not be uploaded.",
      ),
  });

  const remove = useMutation({
    mutationFn: (id) => client.deleteTripMedia(id),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["trip-media", tripId] }),
  });

  const onFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    if (!ALLOWED_MEDIA_TYPES.includes(file.type)) {
      setError(`Use a ${typeLabels} file.`);
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      setError("Files must be 5 MB or smaller.");
      return;
    }
    upload.mutate(file);
  };

  if (mediaQuery.isLoading || tripQuery.isLoading) {
    return (
      <main className="trip-media-page">
        <div className="trip-media-skeleton" />
      </main>
    );
  }
  if (tripQuery.isError || mediaQuery.isError) {
    return (
      <main className="trip-media-page">
        <section className="trip-media-state">
          <h1>Media unavailable</h1>
          <Button
            onClick={() => {
              void tripQuery.refetch();
              void mediaQuery.refetch();
            }}
          >
            Try again
          </Button>
        </section>
      </main>
    );
  }
  if (!tripQuery.data) {
    return (
      <main className="trip-media-page">
        <section className="trip-media-state">
          <h1>Trip not found</h1>
          <Link className="ui-button ui-button-outline" to="/app/trips">
            Back to trips
          </Link>
        </section>
      </main>
    );
  }

  const items = mediaQuery.data ?? [];
  return (
    <main className="trip-media-page">
      <header className="trip-media-header">
        <div>
          <Link to={`/app/trips/${tripId}`}>
            <ArrowLeft size={15} /> {tripQuery.data.title}
          </Link>
          <h1>Media</h1>
          <p>Photos and documents for this trip. {typeLabels}, up to 5 MB.</p>
        </div>
        <label className="trip-media-upload ui-button">
          <Upload size={15} /> {upload.isPending ? "Uploading…" : "Upload file"}
          <input
            accept={ALLOWED_MEDIA_TYPES.join(",")}
            disabled={upload.isPending}
            onChange={onFileChange}
            type="file"
          />
        </label>
      </header>
      <p className="trip-media-help">
        Files stay private to you and the people you invite to this trip.
      </p>
      {error ? (
        <p className="trip-media-error" role="alert">
          {error}
        </p>
      ) : null}
      {remove.isError ? (
        <p className="trip-media-error" role="alert">
          Could not delete the file. Try again.
        </p>
      ) : null}

      {items.length ? (
        <div className="trip-media-grid">
          {items.map((item) => {
            const preview = item.previewUrl ?? item.filePath;
            const isImage = item.type.startsWith("image/");
            return (
              <article className="trip-media-card" key={item.id}>
                <button
                  aria-label={
                    preview
                      ? `Preview ${item.name}`
                      : `Preview unavailable for ${item.name}`
                  }
                  className="trip-media-preview"
                  disabled={!preview}
                  onClick={() =>
                    isImage
                      ? setViewing({ ...item, preview })
                      : window.open(preview, "_blank", "noopener")
                  }
                  type="button"
                >
                  {isImage && preview ? (
                    <img alt="" src={preview} />
                  ) : (
                    <FileText size={28} aria-hidden="true" />
                  )}
                </button>
                <footer className="trip-media-card-footer">
                  <span>{item.name}</span>
                  <span>{sizeLabel(item.size)}</span>
                  {!preview ? (
                    <span>File unavailable. Upload it again to preview.</span>
                  ) : null}
                  <button
                    aria-label={`Delete ${item.name}`}
                    className="trip-media-delete"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(item.id)}
                    type="button"
                  >
                    <Trash2 size={14} />
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="trip-media-state">
          <Upload size={24} aria-hidden="true" />
          <h2>No files yet</h2>
          <p>Add a photo, a ticket or a PDF confirmation for this trip.</p>
        </section>
      )}

      <Modal
        title={viewing?.name ?? "File preview"}
        description={viewing ? sizeLabel(viewing.size) : undefined}
        themeClassName="theme-dark"
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
        open={Boolean(viewing)}
      >
        {viewing ? (
          <img
            alt={viewing.name}
            className="trip-media-viewer-image"
            src={viewing.preview}
          />
        ) : null}
      </Modal>
    </main>
  );
}
