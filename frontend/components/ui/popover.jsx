"use client";
// Implements the popover interface component.
import { Popover as PopoverPrimitive } from "radix-ui";
import { Button } from "./button";
export function Popover({ trigger, children, defaultOpen, label }) {
  return (
    <PopoverPrimitive.Root defaultOpen={defaultOpen}>
      <PopoverPrimitive.Trigger asChild>
        <Button aria-label={label} variant="outline">
          {trigger}
        </Button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          aria-label={label}
          className="ui-popover-content"
          sideOffset={8}
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
