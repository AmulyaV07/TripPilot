// Shares a trip: read-only public link plus viewer and editor invites.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Link2, Mail, Trash2 } from "lucide-react";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Modal } from "../ui/modal";

const roleLabel = { viewer: "Viewer", editor: "Editor" };

export function ShareDialog({ tripId, open, onOpenChange }) {
  const queryClient = useQueryClient();
  const share = useQuery({
    queryKey: ["share", tripId],
    queryFn: () => apiClient.getShareLink(tripId),
    enabled: open && Boolean(tripId),
  });
  const invites = useQuery({
    queryKey: ["invites", tripId],
    queryFn: () => apiClient.listInvites(tripId),
    enabled: open && Boolean(tripId),
  });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const refreshShare = () =>
    queryClient.invalidateQueries({ queryKey: ["share", tripId] });
  const refreshInvites = () =>
    queryClient.invalidateQueries({ queryKey: ["invites", tripId] });

  const createLink = useMutation({
    mutationFn: () => apiClient.createShareLink(tripId),
    onSuccess: refreshShare,
  });
  const revokeLink = useMutation({
    mutationFn: () => apiClient.revokeShareLink(tripId),
    onSuccess: () => {
      setCopied(false);
      return refreshShare();
    },
  });
  const invite = useMutation({
    mutationFn: (input) => apiClient.inviteToTrip(tripId, input),
    onSuccess: () => {
      setEmail("");
      setMessage("Invite saved. Copy its link and send it yourself.");
      return refreshInvites();
    },
    onError: () =>
      setMessage("That invite could not be saved. Check the email address."),
  });
  const setInviteRole = useMutation({
    mutationFn: ({ id, nextRole }) => apiClient.updateInviteRole(id, nextRole),
    onSuccess: refreshInvites,
  });
  const removeInvite = useMutation({
    mutationFn: (id) => apiClient.removeInvite(id),
    onSuccess: refreshInvites,
  });

  const url = share.data
    ? `${window.location.origin}/share/trips/${share.data.token}`
    : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const submitInvite = (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    invite.mutate({ email: email.trim(), role });
  };

  return (
    <Modal
      title="Share this trip"
      description="A read-only link, or an invite with a role."
      open={open}
      onOpenChange={onOpenChange}
    >
      <section className="share-dialog">
        <h3>
          <Link2 size={15} /> Public link
        </h3>
        {share.isLoading ? (
          <p className="share-muted">Checking the link…</p>
        ) : share.data ? (
          <>
            <div className="share-link-row">
              <Input
                aria-label="Public trip link"
                readOnly
                value={url}
                onFocus={(event) => event.target.select()}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => void copyLink()}
              >
                <Copy size={14} /> {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <p className="share-muted">
              Anyone with this link can read the plan. It carries no notes,
              emails, receipts or confirmation codes.
            </p>
            <Button
              type="button"
              variant="ghost"
              disabled={revokeLink.isPending}
              onClick={() => revokeLink.mutate()}
            >
              <Trash2 size={14} /> Revoke link
            </Button>
          </>
        ) : (
          <>
            <p className="share-muted">
              Create a link for a read-only view of this trip.
            </p>
            <Button
              type="button"
              disabled={createLink.isPending}
              onClick={() => createLink.mutate()}
            >
              {createLink.isPending ? "Creating…" : "Create link"}
            </Button>
          </>
        )}
      </section>

      <section className="share-dialog">
        <h3>
          <Mail size={15} /> Invite by email
        </h3>
        <form className="share-invite-form" onSubmit={submitInvite}>
          <Input
            aria-label="Invite email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="friend@example.com"
            required
            type="email"
            value={email}
          />
          <select
            aria-label="Invite role"
            onChange={(event) => setRole(event.target.value)}
            value={role}
          >
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
          </select>
          <Button disabled={invite.isPending} type="submit">
            Invite
          </Button>
        </form>
        <p className="share-muted">
          Email sending is not set up yet, so share the invite link yourself.
        </p>
        {message ? (
          <p className="share-muted" role="status">
            {message}
          </p>
        ) : null}
        {invites.data?.length ? (
          <ul className="share-invites">
            {invites.data.map((entry) => (
              <li key={entry.id}>
                <span>
                  <strong>{entry.email}</strong>
                  <small>{entry.status}</small>
                </span>
                <select
                  aria-label={`Role for ${entry.email}`}
                  onChange={(event) =>
                    setInviteRole.mutate({
                      id: entry.id,
                      nextRole: event.target.value,
                    })
                  }
                  value={entry.role}
                >
                  <option value="viewer">{roleLabel.viewer}</option>
                  <option value="editor">{roleLabel.editor}</option>
                </select>
                <Button
                  aria-label={`Remove invite for ${entry.email}`}
                  type="button"
                  variant="ghost"
                  onClick={() => removeInvite.mutate(entry.id)}
                >
                  <Trash2 size={14} />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="share-muted">No invites yet.</p>
        )}
      </section>
    </Modal>
  );
}
