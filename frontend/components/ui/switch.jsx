"use client";
// Implements the switch interface component.
import { Switch as SwitchPrimitive } from "radix-ui";
export function Switch({ label, defaultChecked, checked, onCheckedChange }) {
  return (
    <label className="inline-flex items-center gap-3">
      <SwitchPrimitive.Root
        aria-label={label}
        checked={checked}
        className="ui-switch"
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
      >
        <SwitchPrimitive.Thumb className="ui-switch-thumb" />
      </SwitchPrimitive.Root>
      <span>{label}</span>
    </label>
  );
}
