// Trip access: the owner, accepted invitees, and editor-only writes.
import { LibraryError } from "./library-memory.js";

export const tripNotFound = () =>
  new LibraryError("NOT_FOUND", 404, "That trip does not exist.");

const forbidden = () =>
  new LibraryError(
    "FORBIDDEN",
    403,
    "Your role on this trip cannot make that change.",
  );

// Owners manage everything. Accepted invitees read, and editors also write.
export async function requireTripAccess(
  repository,
  tripId,
  visitorId,
  { write = false } = {},
) {
  const run = await repository.getRun(tripId);
  if (!run?.ownerId) throw tripNotFound();
  const role =
    run.ownerId === visitorId
      ? "owner"
      : await repository.tripRole(run.id, visitorId);
  if (!role) throw tripNotFound();
  if (write && role === "viewer") throw forbidden();
  return { run, role };
}
