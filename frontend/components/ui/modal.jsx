"use client";
// Implements the modal interface component.
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { Button } from "./button";
export function Modal({
  title,
  description,
  trigger,
  children,
  open,
  defaultOpen,
  onOpenChange,
  onOpenAutoFocus,
  onCloseAutoFocus,
  themeClassName = "",
}) {
  return (
    <Dialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
    >
      {trigger ? (
        <Dialog.Trigger asChild>
          <Button variant="outline">{trigger}</Button>
        </Dialog.Trigger>
      ) : null}
      <Dialog.Portal>
        <Dialog.Overlay className={`ui-modal-overlay ${themeClassName}`} />
        <Dialog.Content
          className={`ui-modal-content ${themeClassName}`}
          onOpenAutoFocus={onOpenAutoFocus}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <header className="mb-5 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="display-font text-xl font-semibold">
                {title}
              </Dialog.Title>
              {description ? (
                <Dialog.Description className="mt-1 text-sm text-muted">
                  {description}
                </Dialog.Description>
              ) : null}
            </div>
            <Dialog.Close asChild>
              <Button
                aria-label="Close dialog"
                className="size-9 min-h-9 p-0"
                variant="ghost"
              >
                <X aria-hidden="true" className="size-4" />
              </Button>
            </Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
