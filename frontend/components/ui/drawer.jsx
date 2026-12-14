"use client";
// Implements the drawer interface component.
import { Drawer as DrawerPrimitive } from "vaul";
import { Button } from "./button";
export function Drawer({
  title,
  trigger,
  children,
  defaultOpen,
  open,
  onOpenChange,
}) {
  return (
    <DrawerPrimitive.Root
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={onOpenChange}
      shouldScaleBackground={false}
    >
      {trigger ? (
        <DrawerPrimitive.Trigger asChild>
          <Button variant="outline">{trigger}</Button>
        </DrawerPrimitive.Trigger>
      ) : null}
      <DrawerPrimitive.Portal>
        <DrawerPrimitive.Overlay className="ui-modal-overlay" />
        <DrawerPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[51] mx-auto max-h-[88vh] max-w-3xl overflow-auto rounded-t-[var(--radius-modal)] border border-border bg-surface p-6 text-foreground shadow-2xl"
        >
          <DrawerPrimitive.Title className="display-font mb-4 text-xl font-semibold">
            {title}
          </DrawerPrimitive.Title>
          {children}
        </DrawerPrimitive.Content>
      </DrawerPrimitive.Portal>
    </DrawerPrimitive.Root>
  );
}
