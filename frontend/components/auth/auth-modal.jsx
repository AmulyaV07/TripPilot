// Presents the shared login modal from every public-page auth entry point.
import { EmailContinueForm } from "./email-continue-form.jsx";
import { plannerPath } from "../../lib/auth/redirects.js";
import { Modal } from "../ui/modal";

export function AuthModal({ open, intent, onOpenChange }) {
  const isAssistant = intent === "assistant";
  return (
    <Modal
      description={
        isAssistant
          ? "Sign in or create an account to start shaping your trip."
          : "Sign in to pick up where your travel plans left off."
      }
      onOpenChange={onOpenChange}
      open={open}
      title={isAssistant ? "Set up your assistant" : "Welcome to TripPilot"}
    >
      <EmailContinueForm returnTo={isAssistant ? plannerPath : undefined} />
    </Modal>
  );
}
