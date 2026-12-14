// Accepts a trip invite link and opens the trip with the invited role.
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button";

export function InvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState("idle");

  const accept = async () => {
    setState("working");
    try {
      const result = await apiClient.acceptInvite(token);
      navigate(`/app/trips/${result.tripId}`);
    } catch {
      setState("error");
    }
  };

  return (
    <main className="invite-page">
      <h1>Trip invite</h1>
      <p className="share-muted">
        An invite gives you the trip with the role the owner chose: a viewer can
        read it, an editor can also add bookings and files.
      </p>
      <Button disabled={state === "working"} onClick={() => void accept()}>
        {state === "working" ? "Opening…" : "Accept invite"}
      </Button>
      {state === "error" ? (
        <p role="alert" className="share-muted">
          This invite is not valid any more. Ask the trip owner for a new link.
        </p>
      ) : null}
    </main>
  );
}
