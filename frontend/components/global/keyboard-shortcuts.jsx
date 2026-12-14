// Global keyboard shortcuts.
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function KeyboardShortcuts() {
  const navigate = useNavigate();
  useEffect(() => {
    let pendingG = false;
    const timer = { id: null };
    const handler = (event) => {
      const target = event.target;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (typing) return;
      if (event.key === "?") {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent("trippilot:shortcuts"));
        return;
      }
      if (event.key.toLowerCase() === "g") {
        pendingG = true;
        clearTimeout(timer.id);
        timer.id = setTimeout(() => {
          pendingG = false;
        }, 800);
        return;
      }
      if (pendingG) {
        pendingG = false;
        clearTimeout(timer.id);
        const key = event.key.toLowerCase();
        if (key === "h") navigate("/app");
        else if (key === "t") navigate("/app/trips");
        else if (key === "p") navigate("/app/plan");
      }
      if (event.key.toLowerCase() === "n") {
        navigate("/app/chats/new");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [navigate]);
  return null;
}
