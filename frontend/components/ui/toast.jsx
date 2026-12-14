"use client";
// Implements the toast interface component.
import { toast } from "sonner";
import { Button } from "./button";
export function Toast({
  label = "Show toast",
  message = "Saved to your trip.",
}) {
  return (
    <Button
      onClick={() =>
        toast.success(message, {
          action: { label: "Undo", onClick: () => toast("Change undone") },
        })
      }
      variant="outline"
    >
      {label}
    </Button>
  );
}
