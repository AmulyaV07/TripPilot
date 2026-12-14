"use client";
// Implements the dropdown menu interface component.
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { Button } from "./button";
export function DropdownMenu({
  trigger,
  triggerLabel,
  triggerClassName = "",
  themeClassName = "",
  items,
}) {
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>
        <Button
          aria-label={triggerLabel}
          className={triggerClassName}
          variant="outline"
        >
          {trigger}
        </Button>
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="end"
          className={`ui-menu-content ${themeClassName}`}
          collisionPadding={12}
          sideOffset={6}
        >
          {items.map((item) => (
            <DropdownMenuPrimitive.Item
              className="ui-menu-item"
              disabled={item.disabled}
              key={item.label}
              onSelect={item.onSelect}
            >
              {item.label}
            </DropdownMenuPrimitive.Item>
          ))}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}
